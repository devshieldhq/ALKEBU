import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
});

app.get("/health", async () => ({
  status: "ok",
  service: "alkebu-api",
  timestamp: new Date().toISOString(),
}));

app.get("/api/v1", async () => ({
  name: "ALKEBU",
  tagline: "Commerce Without Borders.",
  version: "0.1.0",
  status: "foundation",
  capabilities: ["stores", "catalogue", "orders", "fiber-payments"],
}));

const port = Number(process.env.API_PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";

try {
  await app.listen({ port, host });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
