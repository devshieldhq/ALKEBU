import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import jwt from "@fastify/jwt";
import { z } from "zod";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { pool } from "./db.js";
import { registerCheckoutRoutes } from "./checkout.js";
import { checkFiberNode, createFiberInvoice, getFiberInvoice } from "./fiber.js";
import { registerWhatsAppRoutes } from "./whatsapp.js";
import { registerWalletRoutes, registerBuyerWalletRoutes } from "./wallet.js";

const app = Fastify({ logger: true });

// Preserve the exact request bytes so Meta webhook signatures can be verified.
declare module "fastify" { interface FastifyRequest { rawBody?: Buffer } }
app.removeContentTypeParser("application/json");
app.addContentTypeParser("application/json", { parseAs: "buffer" }, (request, body, done) => {
  request.rawBody = body as Buffer;
  try { done(null, JSON.parse((body as Buffer).toString("utf8"))); }
  catch (error) { done(error as Error, undefined); }
});
const jwtSecret = process.env.JWT_SECRET;
const otpSecret = process.env.AUTH_OTP_SECRET;

await app.register(rateLimit, { max: 60, timeWindow: "1 minute" });

const allowedOrigins = (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",").map((origin) => origin.trim()).filter(Boolean);

await app.register(cors, {
  origin: allowedOrigins,
  allowedHeaders: ["Content-Type", "Authorization"],
});
if (jwtSecret) {
  await app.register(jwt, { secret: jwtSecret, sign: { expiresIn: "15m" } });
}

type MerchantToken = { sub: string; phone: string; role: "merchant" };
declare module "fastify" {
  interface FastifyRequest {
    merchant: MerchantToken;
  }
}

const phoneSchema = z.string().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +14155552671");
const slugSchema = z.string().trim().min(3).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const requireDatabase = async (reply: { code: (status: number) => { send: (body: unknown) => unknown } }) => {
  if (!pool) {
    reply.code(503).send({ error: "Database is not configured" });
    return false;
  }
  return true;
};
const authReady = () => Boolean(jwtSecret && otpSecret);
const otpDigest = (challengeId: string, code: string) =>
  createHmac("sha256", otpSecret!).update(challengeId + ":" + code).digest();

const authenticate = async (request: any, reply: any) => {
  if (!jwtSecret) return reply.code(503).send({ error: "Authentication is not configured" });
  try {
    await request.jwtVerify();
    if (request.user?.role !== "merchant" || !request.user?.sub || !request.user?.phone) {
      return reply.code(401).send({ error: "Invalid session" });
    }
    request.merchant = request.user as MerchantToken;
  } catch {
    return reply.code(401).send({ error: "Please verify your WhatsApp number to continue" });
  }
};

const authenticateBuyer = async (request: any, reply: any) => {
  if (!jwtSecret) return reply.code(503).send({ error: "Authentication is not configured" });
  try {
    await request.jwtVerify();
    if (request.user?.role !== "buyer" || !request.user?.sub || !request.user?.phone) {
      return reply.code(401).send({ error: "Invalid buyer session" });
    }
    request.buyer = request.user;
  } catch {
    return reply.code(401).send({ error: "Please verify your WhatsApp number to continue" });
  }
};

async function sendWhatsAppOtp(phone: string, code: string) {
  const version = process.env.WHATSAPP_API_VERSION;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const templateName = process.env.WHATSAPP_OTP_TEMPLATE_NAME ?? "alkebu_login_otp";
  const language = process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE ?? "en";

  if (!version || !/^v\d+\.\d+$/.test(version) || !phoneNumberId || !accessToken) {
    throw new Error("WhatsApp Cloud API is not configured");
  }

  const response = await fetch(
    "https://graph.facebook.com/" + version + "/" + phoneNumberId + "/messages",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: phone.slice(1),
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          components: [{
            type: "body",
            parameters: [{ type: "text", text: code }],
          }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    app.log.error({ status: response.status, detail: detail.slice(0, 500) }, "WhatsApp OTP delivery failed");
    throw new Error("WhatsApp could not deliver the verification code");
  }
}

app.get("/health", async () => ({
  status: "ok",
  service: "alkebu-api",
  timestamp: new Date().toISOString(),
}));

app.get("/health/ready", async (_request, reply) => {
  if (!pool) return reply.code(503).send({ status: "not_ready", reason: "DATABASE_URL is not configured" });
  try {
    await pool.query("SELECT 1");
    return { status: "ready", service: "alkebu-api" };
  } catch (error) {
    app.log.error({ err: error }, "Database readiness check failed");
    return reply.code(503).send({ status: "not_ready", reason: "Database unavailable" });
  }
});

app.get("/api/v1", async () => ({
  name: "ALKEBU",
  tagline: "Commerce Without Borders.",
  version: "0.1.0",
  status: "foundation",
  capabilities: ["whatsapp-conversations", "merchant-and-buyer-onboarding", "location-discovery", "catalogue", "orders", "fiber-only-payments"],
}));

const authRequestSchema = z.object({ phone: phoneSchema, role: z.enum(["buyer", "merchant"]).default("merchant") });
app.post("/api/v1/auth/whatsapp/request", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (request, reply) => {
  const parsed = authRequestSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "Enter a valid phone number in international format, including + and country code." });
  if (!(await requireDatabase(reply))) return;
  if (!authReady()) return reply.code(503).send({ error: "Authentication is not configured yet" });

  const phone = parsed.data.phone;
  try {
    const recent = await pool!.query(
      "SELECT COUNT(*)::int AS count FROM whatsapp_auth_challenges WHERE phone_e164 = $1 AND created_at > now() - interval '15 minutes'",
      [phone],
    );
    if (recent.rows[0].count >= 3) {
      return reply.code(429).send({ error: "Too many codes requested. Please wait before trying again." });
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const challenge = await pool!.query(
      "INSERT INTO whatsapp_auth_challenges (phone_e164, code_hash, expires_at, account_role) VALUES ($1, $2, now() + interval '5 minutes', $3) RETURNING id",
      [phone, otpDigest("pending", code).toString("hex"), parsed.data.role],
    );
    const challengeId = challenge.rows[0].id as string;
    await pool!.query(
      "UPDATE whatsapp_auth_challenges SET code_hash = $2 WHERE id = $1",
      [challengeId, otpDigest(challengeId, code).toString("hex")],
    );

    try {
      await sendWhatsAppOtp(phone, code);
    } catch (error) {
      await pool!.query("DELETE FROM whatsapp_auth_challenges WHERE id = $1", [challengeId]);
      request.log.error({ err: error }, "Unable to send WhatsApp verification code");
      return reply.code(502).send({ error: "We could not send a WhatsApp code. Check the number and try again." });
    }

    return reply.code(202).send({
      message: "Verification code sent on WhatsApp.",
      challengeId,
      expiresInSeconds: 300,
    });
  } catch (error) {
    request.log.error({ err: error }, "WhatsApp login request failed");
    return reply.code(500).send({ error: "Unable to start verification" });
  }
});

const verifySchema = z.object({
  challengeId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
  displayName: z.string().trim().min(2).max(80).optional(),
});
app.post("/api/v1/auth/whatsapp/verify", async (request, reply) => {
  const parsed = verifySchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "Enter the six-digit code and challenge ID." });
  if (!(await requireDatabase(reply))) return;
  if (!authReady()) return reply.code(503).send({ error: "Authentication is not configured yet" });

  const client = await pool!.connect();
  try {
    await client.query("BEGIN");
    const challengeResult = await client.query(
      "SELECT id, phone_e164, code_hash, attempts, expires_at, consumed_at, account_role FROM whatsapp_auth_challenges WHERE id = $1 FOR UPDATE",
      [parsed.data.challengeId],
    );
    if (challengeResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return reply.code(400).send({ error: "Code is invalid or expired. Request a new one." });
    }
    const challenge = challengeResult.rows[0];
    if (challenge.consumed_at || new Date(challenge.expires_at).getTime() <= Date.now() || challenge.attempts >= 5) {
      await client.query("ROLLBACK");
      return reply.code(400).send({ error: "Code is invalid or expired. Request a new one." });
    }

    const expected = Buffer.from(challenge.code_hash, "hex");
    const supplied = otpDigest(parsed.data.challengeId, parsed.data.code);
    const valid = expected.length === supplied.length && timingSafeEqual(expected, supplied);
    if (!valid) {
      await client.query(
        "UPDATE whatsapp_auth_challenges SET attempts = attempts + 1 WHERE id = $1",
        [parsed.data.challengeId],
      );
      await client.query("COMMIT");
      return reply.code(400).send({ error: "That code is incorrect." });
    }

    await client.query(
      "UPDATE whatsapp_auth_challenges SET consumed_at = now() WHERE id = $1",
      [parsed.data.challengeId],
    );
    const accountRole = challenge.account_role === "buyer" ? "buyer" : "merchant";
    const accountResult = accountRole === "buyer"
      ? await client.query(
          `INSERT INTO buyers (display_name, phone_e164)
           VALUES ($1, $2)
           ON CONFLICT (phone_e164) DO UPDATE SET updated_at = now()
           RETURNING id, display_name, phone_e164`,
          [parsed.data.displayName ?? "Buyer " + challenge.phone_e164.slice(-4), challenge.phone_e164],
        )
      : await client.query(
          `INSERT INTO merchants (display_name, phone_e164)
           VALUES ($1, $2)
           ON CONFLICT (phone_e164) DO UPDATE SET updated_at = now()
           RETURNING id, display_name, phone_e164`,
          [parsed.data.displayName ?? "Merchant " + challenge.phone_e164.slice(-4), challenge.phone_e164],
        );
    await client.query("COMMIT");

    const account = accountResult.rows[0];
    const token = app.jwt.sign({ sub: account.id, phone: account.phone_e164, role: accountRole });
    return {
      token,
      tokenType: "Bearer",
      expiresInSeconds: 900,
      [accountRole]: {
        id: account.id,
        displayName: account.display_name,
        whatsappNumber: account.phone_e164,
      },
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    request.log.error({ err: error }, "WhatsApp code verification failed");
    return reply.code(500).send({ error: "Unable to verify code" });
  } finally {
    client.release();
  }
});

app.get("/api/v1/auth/me", { preHandler: authenticate }, async (request) => {
  const result = await pool!.query(
    "SELECT id, display_name, phone_e164, created_at FROM merchants WHERE id = $1",
    [request.merchant.sub],
  );
  if (result.rowCount === 0) return { merchant: null };
  const merchant = result.rows[0];
  return {
    merchant: {
      id: merchant.id,
      displayName: merchant.display_name,
      whatsappNumber: merchant.phone_e164,
      createdAt: merchant.created_at,
    },
  };
});

const storeCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: slugSchema,
  description: z.string().trim().max(1000).optional(),
  baseCurrency: z.string().trim().regex(/^[A-Z]{3}$/),
});
app.post("/api/v1/stores", { preHandler: authenticate }, async (request, reply) => {
  const parsed = storeCreateSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "Invalid store details", details: parsed.error.flatten() });
  if (!(await requireDatabase(reply))) return;

  try {
    const result = await pool!.query(
      "INSERT INTO stores (merchant_id, slug, name, description, base_currency) VALUES ($1, $2, $3, $4, $5) RETURNING id, slug, name, description, base_currency, created_at",
      [request.merchant.sub, parsed.data.slug, parsed.data.name, parsed.data.description ?? null, parsed.data.baseCurrency],
    );
    return reply.code(201).send({ store: result.rows[0] });
  } catch (error: any) {
    if (error?.code === "23505") return reply.code(409).send({ error: "That store URL is already in use." });
    request.log.error({ err: error }, "Store creation failed");
    return reply.code(500).send({ error: "Unable to create store" });
  }
});

const slugParams = z.object({
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});
app.get("/api/v1/stores/:slug", async (request, reply) => {
  const parsed = slugParams.safeParse(request.params);
  if (!parsed.success) return reply.code(400).send({ error: "Invalid store slug" });
  if (!(await requireDatabase(reply))) return;
  try {
    const result = await pool!.query(
      "SELECT id, slug, name, description, base_currency FROM stores WHERE slug = $1 AND is_active = TRUE LIMIT 1",
      [parsed.data.slug],
    );
    if (result.rowCount === 0) return reply.code(404).send({ error: "Store not found" });
    return { store: result.rows[0] };
  } catch (error) {
    request.log.error({ err: error }, "Store lookup failed");
    return reply.code(500).send({ error: "Unable to load store" });
  }
});

app.get("/api/v1/stores/:slug/products", async (request, reply) => {
  const parsed = slugParams.safeParse(request.params);
  if (!parsed.success) return reply.code(400).send({ error: "Invalid store slug" });
  if (!(await requireDatabase(reply))) return;
  try {
    const result = await pool!.query(
      "SELECT p.id, p.sku, p.name, p.description, p.price_minor, p.currency, p.asset_id, p.stock_quantity FROM products p INNER JOIN stores s ON s.id = p.store_id WHERE s.slug = $1 AND s.is_active = TRUE AND p.is_active = TRUE ORDER BY p.created_at DESC",
      [parsed.data.slug],
    );
    return { products: result.rows };
  } catch (error) {
    request.log.error({ err: error }, "Product catalogue lookup failed");
    return reply.code(500).send({ error: "Unable to load catalogue" });
  }
});


const sandboxInvoiceSchema = z.object({
  amountShannons: z.string().regex(/^[1-9]\d{0,7}$/),
  description: z.string().trim().min(1).max(120).optional(),
});
const sandboxInvoiceParams = z.object({
  paymentHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
});
const sandboxEnabled = process.env.FIBER_SANDBOX_ENABLED === "true";

app.get("/api/v1/sandbox/fiber/status", async (_request, reply) => {
  if (!sandboxEnabled) return reply.code(404).send({ error: "Fiber sandbox is disabled." });
  try {
    return { network: "testnet", status: "connected", node: await checkFiberNode() };
  } catch (error) {
    requestFiberLog(error);
    return reply.code(503).send({ network: "testnet", status: "offline", error: "The local Fiber testnet node is not reachable." });
  }
});

app.post("/api/v1/sandbox/invoices", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (request, reply) => {
  if (!sandboxEnabled) return reply.code(404).send({ error: "Fiber sandbox is disabled." });
  const parsed = sandboxInvoiceSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "Invalid sandbox invoice details." });
  const amount = BigInt(parsed.data.amountShannons);
  if (amount > 10_000_000n) return reply.code(422).send({ error: "Sandbox invoices are limited to 10,000,000 shannons." });
  try {
    const invoice = await createFiberInvoice({
      amountShannons: amount,
      description: parsed.data.description ?? "ALKEBU Fiber testnet sandbox",
      expirySeconds: 900,
    });
    return reply.code(201).send({ ...invoice, status: "AWAITING_PAYMENT", expiresAt: new Date(Date.now() + 900_000).toISOString() });
  } catch (error) {
    requestFiberLog(error);
    return reply.code(502).send({ error: "Fiber could not create the testnet invoice. Check that the node is running." });
  }
});

app.get("/api/v1/sandbox/invoices/:paymentHash", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (request, reply) => {
  if (!sandboxEnabled) return reply.code(404).send({ error: "Fiber sandbox is disabled." });
  const parsed = sandboxInvoiceParams.safeParse(request.params);
  if (!parsed.success) return reply.code(400).send({ error: "Invalid Fiber payment hash." });
  try {
    const invoice = await getFiberInvoice(parsed.data.paymentHash);
    return {
      network: "testnet",
      paymentHash: invoice.paymentHash,
      status: invoice.status,
      invoiceAddress: invoice.invoiceAddress,
    };
  } catch (error) {
    requestFiberLog(error);
    return reply.code(502).send({ error: "Fiber could not verify this invoice." });
  }
});

function requestFiberLog(error: unknown) {
  app.log.warn({ err: error }, "Fiber sandbox request failed");
}

await registerCheckoutRoutes(app);
await registerWhatsAppRoutes(app);
await registerWalletRoutes(app, authenticate);
await registerBuyerWalletRoutes(app, authenticateBuyer);

const port = Number(process.env.API_PORT ?? process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";
try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

const shutdown = async () => {
  await app.close();
  await pool?.end();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
