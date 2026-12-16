import type { FastifyInstance, preHandlerHookHandler } from "fastify";
import { z } from "zod";
import { pool } from "./db.js";
import { registerFiberLspTenant } from "./fiber.js";

type Identity = { sub: string; phone: string };
type OwnerType = "buyer" | "merchant";

const registerWalletBody = z.object({
  walletPublicKey: z.string().regex(/^0[23][0-9a-fA-F]{64}$/, "Provide a compressed secp256k1 public key."),
  walletAddress: z.string().trim().min(20).max(512).optional(),
});
const lspRegistrationBody = z.object({
  root_signer_pubkey: z.string().regex(/^(?:0x)?0[23][0-9a-fA-F]{64}$/),
  request_id: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  // The TypeScript Fiber LSP SDK serializes signed_at as a 0x-prefixed hex string.
  signed_at: z.string().regex(/^0x[0-9a-fA-F]{1,16}$/),
  signature: z.string().regex(/^(?:0x)?[0-9a-fA-F]{128}$/),
});
const transactionQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  before: z.string().datetime().optional(),
});

function publicWallet(row: any) {
  return {
    id: row.id,
    ownerType: row.owner_type,
    network: row.network,
    walletPublicKey: row.wallet_public_key,
    fiberNodePublicKey: row.fiber_node_pubkey,
    walletAddress: row.wallet_address,
    fiberTenantId: row.lsp_tenant_id ?? null,
    fiberInvoicePublicKey: row.lsp_invoice_pubkey ?? null,
    fiberTenantExpiresAt: row.lsp_expires_at_ms ?? null,
    fiberRegisteredAt: row.lsp_registered_at ?? null,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function registerOwnerWalletRoutes(
  app: FastifyInstance,
  authenticate: preHandlerHookHandler,
  ownerType: OwnerType,
  basePath: string,
  identityProperty: "merchant" | "buyer",
) {
  const identityFor = (request: any) => request[identityProperty] as Identity;

  app.post(basePath + "/register", {
    preHandler: authenticate,
    config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
  }, async (request, reply) => {
    const parsed = registerWalletBody.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid wallet registration details.", details: parsed.error.flatten() });
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });
    const identity = identityFor(request);

    try {
      const existing = await pool.query(
        "SELECT * FROM wallet_accounts WHERE owner_type = $1 AND (owner_id = $2 OR owner_phone_e164 = $3) LIMIT 1",
        [ownerType, identity.sub, identity.phone],
      );
      if (existing.rowCount) {
        const wallet = existing.rows[0];
        if (wallet.owner_type !== ownerType || wallet.owner_id !== identity.sub || wallet.owner_phone_e164 !== identity.phone) {
          return reply.code(409).send({ error: "A wallet identity is already associated with this phone number." });
        }
        if (wallet.wallet_public_key !== parsed.data.walletPublicKey) {
          return reply.code(409).send({ error: "A wallet is already registered. Key replacement requires the recovery flow." });
        }
        if (parsed.data.walletAddress && wallet.wallet_address && wallet.wallet_address !== parsed.data.walletAddress) {
          return reply.code(409).send({ error: "The registered wallet address cannot be changed through this endpoint." });
        }
        if (parsed.data.walletAddress && !wallet.wallet_address) {
          const updated = await pool.query(
            "UPDATE wallet_accounts SET wallet_address = $1, updated_at = now() WHERE id = $2 RETURNING *",
            [parsed.data.walletAddress, wallet.id],
          );
          return reply.code(200).send({ wallet: publicWallet(updated.rows[0]), created: false });
        }
        return reply.code(200).send({ wallet: publicWallet(wallet), created: false });
      }

      const inserted = await pool.query(
        `INSERT INTO wallet_accounts (owner_type, owner_id, owner_phone_e164, network, wallet_public_key, wallet_address, status)
         VALUES ($1, $2, $3, 'testnet', $4, $5, 'provisioning') RETURNING *`,
        [ownerType, identity.sub, identity.phone, parsed.data.walletPublicKey, parsed.data.walletAddress ?? null],
      );
      return reply.code(201).send({ wallet: publicWallet(inserted.rows[0]), created: true });
    } catch (error: any) {
      if (error?.code === "23505") return reply.code(409).send({ error: "A wallet is already registered for this account or phone number." });
      request.log.error({ err: error }, "Wallet registration failed");
      return reply.code(500).send({ error: "Unable to register wallet." });
    }
  });

  // The SDK creates and signs the wallet identity locally. The API binds the
  // public root key to the authenticated buyer/merchant, then forwards the proof
  // with its server-only operator credential. Tenant tokens are never stored in Supabase.
  app.post(basePath + "/lsp/register", {
    preHandler: authenticate,
    config: { rateLimit: { max: 3, timeWindow: "1 minute" } },
  }, async (request, reply) => {
    const parsed = lspRegistrationBody.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid Hosted LSP registration proof.", details: parsed.error.flatten() });
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });

    const identity = identityFor(request);
    const proof = parsed.data;
    const signedAtMs = Number(BigInt(proof.signed_at));
    const now = Date.now();
    if (!Number.isSafeInteger(signedAtMs) || signedAtMs < now - 5 * 60_000 || signedAtMs > now + 30_000) {
      return reply.code(400).send({ error: "Registration proof timestamp is outside Fiber's accepted window." });
    }

    try {
      const submittedKey = proof.root_signer_pubkey.replace(/^0x/i, "").toLowerCase();
      const wallet = await pool.query(
        "SELECT wallet_public_key, lsp_tenant_id FROM wallet_accounts WHERE owner_type = $1 AND owner_id = $2 AND owner_phone_e164 = $3 LIMIT 1",
        [ownerType, identity.sub, identity.phone],
      );

      if (wallet.rowCount) {
        const ownedKey = String(wallet.rows[0].wallet_public_key).replace(/^0x/i, "").toLowerCase();
        if (submittedKey !== ownedKey) {
          return reply.code(403).send({ error: "The registration proof does not belong to this account's registered wallet key." });
        }
      } else {
        // The SDK generated this root key locally and the Hosted LSP validates its
        // signature. Create the account row automatically; never accept private keys.
        await pool.query(
          `INSERT INTO wallet_accounts
             (owner_type, owner_id, owner_phone_e164, network, wallet_public_key, status)
           VALUES ($1, $2, $3, 'testnet', $4, 'provisioning')`,
          [ownerType, identity.sub, identity.phone, submittedKey],
        );
      }

      const registration = await registerFiberLspTenant(proof);
      if (registration.tenant.root_signer_pubkey?.replace(/^0x/i, "").toLowerCase() !== submittedKey) {
        return reply.code(502).send({ error: "Hosted Fiber LSP returned a tenant for a different wallet key." });
      }
      const existingTenantId = wallet.rows[0]?.lsp_tenant_id as string | null ?? null;
      if (existingTenantId && existingTenantId !== registration.tenant.tenant_id) {
        return reply.code(409).send({ error: "This wallet is already bound to a different Hosted LSP tenant." });
      }
      const expiresAtMs = Number(BigInt(registration.expires_at_ms));
      if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs <= now) {
        return reply.code(502).send({ error: "Hosted Fiber LSP returned an invalid tenant-token expiry." });
      }
      await pool.query(
        `UPDATE wallet_accounts
         SET lsp_tenant_id = $1, lsp_invoice_pubkey = $2,
             lsp_expires_at_ms = $3, lsp_registered_at = now(), updated_at = now()
         WHERE owner_type = $4 AND owner_id = $5 AND owner_phone_e164 = $6`,
        [registration.tenant.tenant_id, registration.tenant.invoice_pubkey, expiresAtMs, ownerType, identity.sub, identity.phone],
      );
      // Return the exact RegisterLspTenantResult shape expected by the client SDK.
      // The tenant token is returned only to this authenticated owner and is never persisted.
      return reply.code(200).send(registration);
    } catch (error: any) {
      request.log.warn({ message: error?.message }, "Hosted LSP tenant registration failed");
      const message = String(error?.message ?? "");
      if (error?.code === "23505") return reply.code(409).send({ error: "This Hosted LSP tenant is already linked to another wallet." });
      if (message.includes("not configured")) return reply.code(503).send({ error: "Hosted Fiber LSP registration is not configured yet." });
      return reply.code(502).send({ error: "Hosted Fiber LSP registration failed. The wallet may retry with a fresh request ID and proof." });
    }
  });

  app.get(basePath + "/me", { preHandler: authenticate }, async (request, reply) => {
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });
    const identity = identityFor(request);
    try {
      const result = await pool.query(
        "SELECT * FROM wallet_accounts WHERE owner_type = $1 AND owner_id = $2 AND owner_phone_e164 = $3 LIMIT 1",
        [ownerType, identity.sub, identity.phone],
      );
      if (!result.rowCount) return reply.code(404).send({ error: "No wallet is registered for this account yet." });
      return { wallet: publicWallet(result.rows[0]) };
    } catch (error) {
      request.log.error({ err: error }, "Wallet lookup failed");
      return reply.code(500).send({ error: "Unable to load wallet." });
    }
  });

  app.get(basePath + "/me/transactions", { preHandler: authenticate }, async (request, reply) => {
    const parsed = transactionQuery.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid transaction pagination." });
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });
    const identity = identityFor(request);
    try {
      const walletResult = await pool.query(
        "SELECT id FROM wallet_accounts WHERE owner_type = $1 AND owner_id = $2 AND owner_phone_e164 = $3 LIMIT 1",
        [ownerType, identity.sub, identity.phone],
      );
      if (!walletResult.rowCount) return reply.code(404).send({ error: "No wallet is registered for this account yet." });
      const result = await pool.query(
        `SELECT id, direction, status, amount_shannons, asset_id, payment_hash, fiber_transaction_id,
                counterparty_public_key, description, created_at, settled_at
         FROM wallet_transactions
         WHERE wallet_id = $1 AND ($2::timestamptz IS NULL OR created_at < $2)
         ORDER BY created_at DESC LIMIT $3`,
        [walletResult.rows[0].id, parsed.data.before ?? null, parsed.data.limit],
      );
      return {
        transactions: result.rows.map((row: any) => ({
          id: row.id,
          direction: row.direction,
          status: row.status,
          amountShannons: String(row.amount_shannons),
          assetId: row.asset_id,
          paymentHash: row.payment_hash,
          fiberTransactionId: row.fiber_transaction_id,
          counterpartyPublicKey: row.counterparty_public_key,
          description: row.description,
          createdAt: row.created_at,
          settledAt: row.settled_at,
        })),
        limit: parsed.data.limit,
      };
    } catch (error) {
      request.log.error({ err: error }, "Wallet transaction lookup failed");
      return reply.code(500).send({ error: "Unable to load wallet transactions." });
    }
  });
}

/** Authenticated merchant wallet registry. Public keys only; no private key or LSP tenant is created here. */
export function registerWalletRoutes(app: FastifyInstance, authenticateMerchant: preHandlerHookHandler) {
  return registerOwnerWalletRoutes(app, authenticateMerchant, "merchant", "/api/v1/wallets", "merchant");
}

/** Buyer wallets are isolated from merchant wallets and use buyer-scoped sessions. */
export function registerBuyerWalletRoutes(app: FastifyInstance, authenticateBuyer: preHandlerHookHandler) {
  return registerOwnerWalletRoutes(app, authenticateBuyer, "buyer", "/api/v1/buyer/wallets", "buyer");
}
