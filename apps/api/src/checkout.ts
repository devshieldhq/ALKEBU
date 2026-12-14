import type { FastifyInstance } from "fastify";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { pool } from "./db.js";
import { createFiberInvoice, getFiberInvoice } from "./fiber.js";

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const checkoutToken = () => randomBytes(32).toString("base64url");
const checkoutParams = z.object({ token: z.string().min(40).max(100) });
const orderBody = z.object({
  storeSlug: z.string().trim().min(3).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  idempotencyKey: z.string().trim().min(8).max(128),
  customer: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
  }),
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().min(1).max(50),
  })).min(1).max(30),
});

async function expireAbandonedCheckouts() {
  if (!pool) return;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `WITH expired AS (
         UPDATE orders SET status = 'EXPIRED', updated_at = now()
         WHERE status = 'AWAITING_PAYMENT' AND checkout_expires_at <= now()\n           AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = orders.id AND p.status NOT IN ('EXPIRED','CANCELLED','FAILED'))
         RETURNING id
       ), released AS (
         SELECT oi.product_id, SUM(oi.quantity)::int AS quantity
         FROM order_items oi JOIN expired e ON e.id = oi.order_id
         WHERE oi.product_id IS NOT NULL GROUP BY oi.product_id
       )
       UPDATE products p SET stock_quantity = p.stock_quantity + released.quantity, updated_at = now()
       FROM released WHERE p.id = released.product_id`,
    );
    await client.query(
      "UPDATE payments SET status = 'EXPIRED', updated_at = now() WHERE status IN ('CREATED','INVOICE_GENERATED','AWAITING_PAYMENT') AND order_id IN (SELECT id FROM orders WHERE status = 'EXPIRED')",
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function registerCheckoutRoutes(app: FastifyInstance) {
  app.post("/api/v1/orders", { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (request, reply) => {
    const parsed = orderBody.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "Invalid checkout details", details: parsed.error.flatten() });
    if (!pool) return reply.code(503).send({ error: "Checkout database is not configured" });

    const client = await pool.connect();
    try {
      await expireAbandonedCheckouts();
      await client.query("BEGIN");
      const storeResult = await client.query(
        "SELECT id, name, base_currency FROM stores WHERE slug = $1 AND is_active = TRUE FOR SHARE",
        [parsed.data.storeSlug],
      );
      if (!storeResult.rowCount) {
        await client.query("ROLLBACK");
        return reply.code(404).send({ error: "Store not found" });
      }
      const store = storeResult.rows[0];
      const duplicate = await client.query(
        "SELECT id FROM orders WHERE store_id = $1 AND idempotency_key = $2",
        [store.id, parsed.data.idempotencyKey],
      );
      if (duplicate.rowCount) {
        await client.query("ROLLBACK");
        return reply.code(409).send({ error: "This checkout request was already used. Start a new checkout." });
      }

      if (store.base_currency !== "CKB") {
        await client.query("ROLLBACK");
        return reply.code(422).send({ error: "Fiber testnet checkout currently accepts CKB-priced stores only." });
      }

      const requested = new Map<string, number>();
      for (const item of parsed.data.items) requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity);
      const productIds = [...requested.keys()];
      const productResult = await client.query(
        "SELECT id, name, price_minor, currency, asset_id, stock_quantity FROM products WHERE store_id = $1 AND id = ANY($2::uuid[]) AND is_active = TRUE FOR UPDATE",
        [store.id, productIds],
      );
      if (productResult.rowCount !== productIds.length) {
        await client.query("ROLLBACK");
        return reply.code(422).send({ error: "One or more products are unavailable." });
      }

      let subtotal = 0n;
      const lines = [];
      for (const product of productResult.rows) {
        const quantity = requested.get(product.id)!;
        if (product.currency !== "CKB" || (product.asset_id && product.asset_id !== "CKB")) {
          await client.query("ROLLBACK");
          return reply.code(422).send({ error: "Every product in this checkout must be priced in native CKB." });
        }
        if (Number(product.stock_quantity) < quantity) {
          await client.query("ROLLBACK");
          return reply.code(409).send({ error: product.name + " does not have enough stock." });
        }
        const unitPrice = BigInt(product.price_minor);
        const lineTotal = unitPrice * BigInt(quantity);
        if (lineTotal <= 0n) {
          await client.query("ROLLBACK");
          return reply.code(422).send({ error: "Products must have a price greater than zero." });
        }
        subtotal += lineTotal;
        lines.push({ ...product, quantity, unitPrice: unitPrice.toString(), lineTotal: lineTotal.toString() });
      }
      if (subtotal > 9_000_000_000_000_000n) {
        await client.query("ROLLBACK");
        return reply.code(422).send({ error: "Checkout total exceeds the supported limit." });
      }

      const customerResult = await client.query(
        "INSERT INTO customers (display_name, email) VALUES ($1, $2) RETURNING id",
        [parsed.data.customer.name, parsed.data.customer.email.toLowerCase()],
      );
      const token = checkoutToken();
      const orderResult = await client.query(
        `INSERT INTO orders (store_id, customer_id, status, subtotal_minor, total_minor, currency, idempotency_key, checkout_token_hash, checkout_expires_at)
         VALUES ($1, $2, 'AWAITING_PAYMENT', $3, $3, 'CKB', $4, $5, now() + interval '30 minutes')
         RETURNING id, order_number, status, total_minor, currency, checkout_expires_at`,
        [store.id, customerResult.rows[0].id, subtotal.toString(), parsed.data.idempotencyKey, tokenHash(token)],
      );
      const order = orderResult.rows[0];
      for (const line of lines) {
        const stockUpdate = await client.query(
          "UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = now() WHERE id = $2 AND stock_quantity >= $1",
          [line.quantity, line.id],
        );
        if (stockUpdate.rowCount !== 1) throw new Error("Inventory changed during checkout. Please retry.");
        await client.query(
          "INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price_minor, line_total_minor) VALUES ($1, $2, $3, $4, $5, $6)",
          [order.id, line.id, line.name, line.quantity, line.unitPrice, line.lineTotal],
        );
      }
      await client.query("COMMIT");
      return reply.code(201).send({
        checkoutToken: token,
        order: {
          id: order.id,
          orderNumber: order.order_number,
          status: order.status,
          totalShannons: String(order.total_minor),
          currency: order.currency,
          expiresAt: order.checkout_expires_at,
        },
      });
    } catch (error: any) {
      await client.query("ROLLBACK").catch(() => undefined);
      if (error?.code === "23505") return reply.code(409).send({ error: "This checkout request was already used." });
      request.log.error({ err: error }, "Order creation failed");
      return reply.code(500).send({ error: "Unable to create checkout" });
    } finally {
      client.release();
    }
  });

  app.post("/api/v1/checkout/:token/fiber-invoice", { config: { rateLimit: { max: 8, timeWindow: "1 minute" } } }, async (request, reply) => {
    const params = checkoutParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Invalid checkout token" });
    if (!pool) return reply.code(503).send({ error: "Checkout database is not configured" });
    try {
      await expireAbandonedCheckouts();
      const hash = tokenHash(params.data.token);
      const orderResult = await pool.query(
        "SELECT id, order_number, total_minor, status, checkout_expires_at FROM orders WHERE checkout_token_hash = $1",
        [hash],
      );
      if (!orderResult.rowCount) return reply.code(404).send({ error: "Checkout not found" });
      const order = orderResult.rows[0];
      if (order.status !== "AWAITING_PAYMENT" || new Date(order.checkout_expires_at).getTime() <= Date.now()) {
        return reply.code(410).send({ error: "This checkout has expired or is no longer payable." });
      }
      const existing = await pool.query(
        "SELECT invoice_reference, payment_hash, amount_minor, invoice_expires_at, status FROM payments WHERE order_id = $1",
        [order.id],
      );
      if (existing.rowCount) {
        const payment = existing.rows[0];
        if (["EXPIRED", "CANCELLED", "FAILED"].includes(payment.status)) {
          return reply.code(410).send({ error: "This Fiber invoice has expired. Start a new checkout." });
        }
        if (payment.invoice_reference && payment.payment_hash) {
          return {
            invoiceAddress: payment.invoice_reference,
            paymentHash: payment.payment_hash,
            amountShannons: String(payment.amount_minor),
            expiresAt: payment.invoice_expires_at,
            status: payment.status,
          };
        }
        return reply.code(409).send({ error: "Invoice creation is already processing. Retry shortly." });
      }

      const inserted = await pool.query(
        "INSERT INTO payments (order_id, provider, network, asset_id, amount_minor, status) VALUES ($1, 'fiber', 'testnet', 'CKB', $2, 'CREATED') RETURNING id",
        [order.id, order.total_minor],
      );
      const paymentId = inserted.rows[0].id;
      try {
        const invoice = await createFiberInvoice({
          amountShannons: BigInt(order.total_minor),
          description: "ALKEBU order " + order.order_number,
          expirySeconds: 900,
        });
        const expiresAt = new Date(Math.min(Date.now() + 900_000, new Date(order.checkout_expires_at).getTime()));
        await pool.query(
          "UPDATE payments SET invoice_reference = $1, payment_hash = $2, invoice_expires_at = $3, status = 'AWAITING_PAYMENT', updated_at = now() WHERE id = $4",
          [invoice.invoiceAddress, invoice.paymentHash, expiresAt, paymentId],
        );
        return {
          invoiceAddress: invoice.invoiceAddress,
          paymentHash: invoice.paymentHash,
          amountShannons: invoice.amountShannons,
          currency: invoice.currency,
          expiresAt,
          status: "AWAITING_PAYMENT",
        };
      } catch (error) {
        await pool.query("DELETE FROM payments WHERE id = $1 AND status = 'CREATED'", [paymentId]);
        request.log.error({ err: error }, "Fiber invoice creation failed");
        return reply.code(502).send({ error: "Fiber testnet could not create an invoice. Please retry." });
      }
    } catch (error: any) {
      if (error?.code === "23505") return reply.code(409).send({ error: "Invoice creation is already processing. Retry shortly." });
      request.log.error({ err: error }, "Checkout invoice endpoint failed");
      return reply.code(500).send({ error: "Unable to create payment invoice" });
    }
  });

  app.get("/api/v1/checkout/:token", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (request, reply) => {
    const params = checkoutParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "Invalid checkout token" });
    if (!pool) return reply.code(503).send({ error: "Checkout database is not configured" });
    try {
      await expireAbandonedCheckouts();
      const result = await pool.query(
        `SELECT o.id, o.order_number, o.status AS order_status, o.total_minor, o.currency, o.checkout_expires_at,
                p.id AS payment_id, p.payment_hash, p.invoice_reference, p.amount_minor, p.status AS payment_status,
                p.invoice_expires_at
         FROM orders o LEFT JOIN payments p ON p.order_id = o.id
         WHERE o.checkout_token_hash = $1`,
        [tokenHash(params.data.token)],
      );
      if (!result.rowCount) return reply.code(404).send({ error: "Checkout not found" });
      const row = result.rows[0];
      let paymentStatus = row.payment_status ?? null;
      if (row.payment_hash && ["AWAITING_PAYMENT", "INVOICE_GENERATED"].includes(paymentStatus)) {
        const receipt = await getFiberInvoice(row.payment_hash);
        const invoice = receipt.invoice as any;
        const invoiceAmount = invoice?.amount;
        const expectedAmount = "0x" + BigInt(row.amount_minor).toString(16);
        const invoiceHash = invoice?.data?.paymentHash ?? invoice?.data?.payment_hash;
        if (typeof invoiceHash !== "string" || invoiceHash.toLowerCase() !== row.payment_hash.toLowerCase() || receipt.invoiceAddress !== row.invoice_reference) {
          request.log.error({ paymentId: row.payment_id }, "Fiber invoice identity mismatch");
          return reply.code(502).send({ error: "Payment verification could not be completed." });
        }
        if (receipt.status === "Paid") {
          if (String(invoiceAmount).toLowerCase() !== expectedAmount.toLowerCase() || invoice?.currency !== "Fibt") {
            request.log.error({ paymentId: row.payment_id }, "Fiber invoice amount or asset mismatch");
            return reply.code(502).send({ error: "Payment verification could not be completed." });
          }
          const client = await pool.connect();
          try {
            await client.query("BEGIN");
            const locked = await client.query("SELECT id, order_id, status FROM payments WHERE id = $1 FOR UPDATE", [row.payment_id]);
            if (locked.rowCount && locked.rows[0].status !== "PAID") {
              await client.query(
                "INSERT INTO payment_events (payment_id, provider_event_id, event_type, payload) VALUES ($1, $2, 'Paid', $3::jsonb) ON CONFLICT (provider_event_id) DO NOTHING",
                [row.payment_id, "fiber:" + row.payment_hash + ":Paid", JSON.stringify({ paymentHash: row.payment_hash, verifiedAt: new Date().toISOString() })],
              );
              await client.query("UPDATE payments SET status = 'PAID', verified_at = now(), updated_at = now() WHERE id = $1", [row.payment_id]);
              await client.query("UPDATE orders SET status = 'PAID', updated_at = now() WHERE id = $1 AND status = 'AWAITING_PAYMENT'", [row.id]);
            }
            await client.query("COMMIT");
            paymentStatus = "PAID";
          } catch (error) {
            await client.query("ROLLBACK").catch(() => undefined);
            throw error;
          } finally {
            client.release();
          }
        } else if (receipt.status === "Expired" || receipt.status === "Cancelled") {
          await pool.query("UPDATE payments SET status = $1, updated_at = now() WHERE id = $2 AND status <> 'PAID'", [receipt.status.toUpperCase(), row.payment_id]);
          paymentStatus = receipt.status.toUpperCase();
          await expireAbandonedCheckouts();
        }
      }
      return {
        order: {
          id: row.id,
          orderNumber: row.order_number,
          status: row.order_status === "AWAITING_PAYMENT" && paymentStatus === "PAID"
            ? "PAID"
            : row.order_status === "AWAITING_PAYMENT" && new Date(row.checkout_expires_at).getTime() <= Date.now() && ["EXPIRED", "CANCELLED", "FAILED"].includes(paymentStatus)
              ? "EXPIRED"
              : row.order_status,
          totalShannons: String(row.total_minor),
          currency: row.currency,
          expiresAt: row.checkout_expires_at,
        },
        payment: row.payment_id ? {
          status: paymentStatus,
          invoiceAddress: row.invoice_reference,
          paymentHash: row.payment_hash,
          amountShannons: String(row.amount_minor),
          expiresAt: row.invoice_expires_at,
        } : null,
      };
    } catch (error) {
      request.log.error({ err: error }, "Checkout status verification failed");
      return reply.code(502).send({ error: "Unable to verify Fiber payment status right now." });
    }
  });
}
