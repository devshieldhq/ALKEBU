import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import { z } from "zod";
import { pool } from "./db.js";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
});

app.get("/health", async () => ({
  status: "ok",
  service: "alkebu-api",
  timestamp: new Date().toISOString(),
}));

app.get("/health/ready", async (_request, reply) => {
  if (!pool) {
    return reply.code(503).send({ status: "not_ready", reason: "DATABASE_URL is not configured" });
  }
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
  capabilities: ["stores", "catalogue", "orders", "fiber-payments"],
}));

const slugParams = z.object({
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

app.get("/api/v1/stores/:slug", async (request, reply) => {
  const parsed = slugParams.safeParse(request.params);
  if (!parsed.success) return reply.code(400).send({ error: "Invalid store slug" });
  if (!pool) return reply.code(503).send({ error: "Database is not configured" });

  try {
    const result = await pool.query(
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
  if (!pool) return reply.code(503).send({ error: "Database is not configured" });

  try {
    const result = await pool.query(
      "SELECT p.id, p.sku, p.name, p.description, p.price_minor, p.currency, p.asset_id, p.stock_quantity FROM products p INNER JOIN stores s ON s.id = p.store_id WHERE s.slug = $1 AND s.is_active = TRUE AND p.is_active = TRUE ORDER BY p.created_at DESC",
      [parsed.data.slug],
    );
    return { products: result.rows };
  } catch (error) {
    request.log.error({ err: error }, "Product catalogue lookup failed");
    return reply.code(500).send({ error: "Unable to load catalogue" });
  }
});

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
