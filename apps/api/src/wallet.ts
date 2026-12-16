import type { FastifyInstance, preHandlerHookHandler } from "fastify";
import { z } from "zod";
import { pool } from "./db.js";

type MerchantIdentity = {
  sub: string;
  phone: string;
  role: "merchant";
};

const registerWalletBody = z.object({
  walletPublicKey: z.string().regex(/^0[23][0-9a-fA-F]{64}$/, "Provide a compressed secp256k1 public key."),
  walletAddress: z.string().trim().min(20).max(512).optional(),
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
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Registers a client-generated public wallet identity for the authenticated merchant.
 * This deliberately does not create keys, register an LSP tenant, or claim the wallet is funded.
 */
export async function registerWalletRoutes(
  app: FastifyInstance,
  authenticateMerchant: preHandlerHookHandler,
) {
  app.post("/api/v1/wallets/register", { preHandler: authenticateMerchant, config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (request, reply) => {
    const parsed = registerWalletBody.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid wallet registration details.", details: parsed.error.flatten() });
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });

    const merchant = (request as typeof request & { merchant: MerchantIdentity }).merchant;
    try {
      const existing = await pool.query(
        "SELECT * FROM wallet_accounts WHERE (owner_type = 'merchant' AND owner_id = $1) OR owner_phone_e164 = $2 LIMIT 1",
        [merchant.sub, merchant.phone],
      );
      if (existing.rowCount) {
        const wallet = existing.rows[0];
        if (wallet.owner_type !== "merchant" || wallet.owner_id !== merchant.sub || wallet.owner_phone_e164 !== merchant.phone) {
          return reply.code(409).send({ error: "A wallet identity is already associated with this phone number." });
        }
        if (wallet.wallet_public_key !== parsed.data.walletPublicKey) {
          return reply.code(409).send({ error: "A wallet is already registered. Wallet key replacement requires the recovery flow." });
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
         VALUES ('merchant', $1, $2, 'testnet', $3, $4, 'provisioning')
         RETURNING *`,
        [merchant.sub, merchant.phone, parsed.data.walletPublicKey, parsed.data.walletAddress ?? null],
      );
      return reply.code(201).send({ wallet: publicWallet(inserted.rows[0]), created: true });
    } catch (error: any) {
      if (error?.code === "23505") {
        return reply.code(409).send({ error: "A wallet is already registered for this merchant or phone number." });
      }
      request.log.error({ err: error }, "Wallet registration failed");
      return reply.code(500).send({ error: "Unable to register wallet." });
    }
  });

  app.get("/api/v1/wallets/me", { preHandler: authenticateMerchant }, async (request, reply) => {
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });
    const merchant = (request as typeof request & { merchant: MerchantIdentity }).merchant;
    try {
      const result = await pool.query(
        "SELECT * FROM wallet_accounts WHERE owner_type = 'merchant' AND owner_id = $1 AND owner_phone_e164 = $2 LIMIT 1",
        [merchant.sub, merchant.phone],
      );
      if (!result.rowCount) return reply.code(404).send({ error: "No wallet is registered for this merchant yet." });
      return { wallet: publicWallet(result.rows[0]) };
    } catch (error) {
      request.log.error({ err: error }, "Wallet lookup failed");
      return reply.code(500).send({ error: "Unable to load wallet." });
    }
  });

  app.get("/api/v1/wallets/me/transactions", { preHandler: authenticateMerchant }, async (request, reply) => {
    const parsed = transactionQuery.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid transaction pagination." });
    if (!pool) return reply.code(503).send({ error: "Wallet database is not configured." });
    const merchant = (request as typeof request & { merchant: MerchantIdentity }).merchant;
    try {
      const walletResult = await pool.query(
        "SELECT id FROM wallet_accounts WHERE owner_type = 'merchant' AND owner_id = $1 AND owner_phone_e164 = $2 LIMIT 1",
        [merchant.sub, merchant.phone],
      );
      if (!walletResult.rowCount) return reply.code(404).send({ error: "No wallet is registered for this merchant yet." });
      const result = await pool.query(
        `SELECT id, direction, status, amount_shannons, asset_id, payment_hash, fiber_transaction_id,
                counterparty_public_key, description, created_at, settled_at
         FROM wallet_transactions
         WHERE wallet_id = $1 AND ($2::timestamptz IS NULL OR created_at < $2)
         ORDER BY created_at DESC
         LIMIT $3`,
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
