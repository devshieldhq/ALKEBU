import type { FastifyInstance } from "fastify";
import { createHmac, timingSafeEqual } from "node:crypto";
import { pool } from "./db.js";
import { createFiberInvoice, getFiberInvoice } from "./fiber.js";

type IncomingMessage = {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string; payload?: string };
  interactive?: { button_reply?: { id?: string; title?: string }; list_reply?: { id?: string; title?: string } };
  location?: { latitude?: number; longitude?: number; name?: string; address?: string };
  image?: { id?: string; caption?: string };
};

const phone = (value: string) => "+" + value.replace(/^\+/, "");
const normalize = (value: string) => value.trim().toLowerCase();
const config = () => ({
  version: process.env.WHATSAPP_API_VERSION,
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  token: process.env.WHATSAPP_ACCESS_TOKEN,
});

async function sendText(to: string, body: string) {
  const { version, phoneNumberId, token } = config();
  if (!version || !phoneNumberId || !token) {
    if ((process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") && pool) {
      await pool.query("INSERT INTO whatsapp_dev_outbox (recipient_phone, message_text) VALUES ($1, $2)", [to, body]);
      return;
    }
    throw new Error("WhatsApp Cloud API is not configured");
  }
  const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: to.replace(/^\+/, ""), type: "text", text: { preview_url: false, body } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`WhatsApp send failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
}

function extractMessages(payload: any): IncomingMessage[] {
  const messages: IncomingMessage[] = [];
  for (const entry of payload?.entry ?? []) for (const change of entry?.changes ?? []) {
    for (const message of change?.value?.messages ?? []) messages.push(message as IncomingMessage);
  }
  return messages;
}

export async function registerWhatsAppRoutes(app: FastifyInstance) {
  app.get("/api/v1/whatsapp/webhook", async (request, reply) => {
    const query = request.query as Record<string, string>;
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    if (query["hub.mode"] === "subscribe" && verifyToken && query["hub.verify_token"] === verifyToken) {
      return reply.type("text/plain").send(query["hub.challenge"] ?? "");
    }
    return reply.code(403).send("Webhook verification failed");
  });

  if ((process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test")) {
    app.post("/api/v1/whatsapp/dev/message", async (request, reply) => {
      if (!pool) return reply.code(503).send({ error: "Database is not configured" });
      const body = request.body as { phone?: string; text?: string; location?: { latitude: number; longitude: number; name?: string; address?: string }; imageMediaId?: string };
      if (!body?.phone || !/^\+?[1-9]\d{7,14}$/.test(body.phone) || (!body.text?.trim() && !body.location && !body.imageMediaId)) return reply.code(400).send({ error: "Provide a valid phone and text, location or imageMediaId." });
      const sender = phone(body.phone);
      const before = await pool.query("SELECT COALESCE(MAX(id), 0) AS last_id FROM whatsapp_dev_outbox");
      const message: IncomingMessage = body.location ? { id: "dev-" + Date.now(), from: sender.replace(/^\+/, ""), type: "location", location: body.location } : body.imageMediaId ? { id: "dev-" + Date.now(), from: sender.replace(/^\+/, ""), type: "image", image: { id: body.imageMediaId } } : { id: "dev-" + Date.now(), from: sender.replace(/^\+/, ""), type: "text", text: { body: body.text } };
      await handleMessage(sender, message);
      const outbox = await pool.query("SELECT message_text FROM whatsapp_dev_outbox WHERE id > $1 ORDER BY id", [before.rows[0].last_id]);
      return { phone: sender, replies: outbox.rows.map((row: { message_text: string }) => row.message_text) };
    });
  }
  app.post("/api/v1/whatsapp/webhook", { config: { rateLimit: { max: 300, timeWindow: "1 minute" } } }, async (request, reply) => {
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    const rawBody = (request as typeof request & { rawBody?: Buffer }).rawBody;
    const signature = request.headers["x-hub-signature-256"];
    if (!appSecret || !rawBody || typeof signature !== "string") {
      return reply.code(503).send({ error: "WhatsApp webhook signature verification is not configured" });
    }
    const expected = "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex");
    const suppliedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (suppliedBuffer.length !== expectedBuffer.length || !timingSafeEqual(suppliedBuffer, expectedBuffer)) {
      return reply.code(401).send({ error: "Invalid webhook signature" });
    }
    if (!pool) return reply.code(503).send({ error: "Database is not configured" });

    const messages = extractMessages(request.body);
    for (const message of messages) {
      if (!message.id || !message.from) continue;
      const sender = phone(message.from);
      const inserted = await pool.query(
        "INSERT INTO whatsapp_inbound_messages (message_id, sender_phone, message_type) VALUES ($1, $2, $3) ON CONFLICT (message_id) DO NOTHING RETURNING message_id",
        [message.id, sender, message.type ?? "unknown"],
      );
      if (!inserted.rowCount) continue;

      try {
        await handleMessage(sender, message);
      } catch (error) {
        request.log.error({ err: error, messageId: message.id }, "ALKEBU WhatsApp message handling failed");
        await sendText(sender, "Sorry, I hit a temporary problem. Please send your message again in a moment.");
      }
    }
    return reply.code(200).send({ received: true });
  });
}

async function handleMessage(sender: string, message: IncomingMessage) {
  if (!pool) return;
  const text = message.text?.body?.trim() ?? message.button?.payload ?? message.button?.text
    ?? message.interactive?.button_reply?.id ?? message.interactive?.list_reply?.id ?? "";
  const command = normalize(text);
  const contactResult = await pool.query(
    "INSERT INTO whatsapp_contacts (phone_e164) VALUES ($1) ON CONFLICT (phone_e164) DO UPDATE SET last_seen_at = now() RETURNING role, state, display_name, latitude, longitude",
    [sender],
  );
  const contact = contactResult.rows[0];


  const merchantAction = /^(accept|decline)\s+([0-9a-f-]{36})$/i.exec(text);
  if (merchantAction && contact.role === "merchant") {
    const decision = merchantAction[1].toLowerCase() === "accept" ? "ACCEPTED" : "DECLINED";
    const request = await pool.query("UPDATE alkebu_booking_requests SET status = $1, updated_at = now() WHERE id = $2 AND merchant_phone = $3 AND status = 'REQUESTED' RETURNING buyer_phone, listing_id", [decision, merchantAction[2], sender]);
    if (!request.rowCount) return sendText(sender, "That booking request was not found or is no longer awaiting your response.");
    const item = await pool.query("SELECT title FROM alkebu_listings WHERE id = $1", [request.rows[0].listing_id]);
    await sendText(request.rows[0].buyer_phone, decision === "ACCEPTED" ? "Good news! The merchant accepted your request for *" + item.rows[0].title + "*. Reply *pay " + merchantAction[2] + "* to create your Fiber invoice." : "The merchant could not accept your request for *" + item.rows[0].title + "*. No payment was taken.");
    return sendText(sender, "Booking request " + decision.toLowerCase() + ".");
  }
  const payAction = /^pay\s+([0-9a-f-]{36})$/i.exec(text);
  if (payAction && contact.role === "buyer") {
    const request = await pool.query("SELECT b.id, b.status, b.amount_shannons, b.payment_hash, b.invoice_reference, b.invoice_expires_at, l.title FROM alkebu_booking_requests b JOIN alkebu_listings l ON l.id = b.listing_id WHERE b.id = $1 AND b.buyer_phone = $2", [payAction[1], sender]);
    if (!request.rowCount) return sendText(sender, "I could not find that booking request.");
    const item = request.rows[0];
    if (item.status !== "ACCEPTED" && item.status !== "AWAITING_PAYMENT") return sendText(sender, "The merchant must accept the booking before payment can begin.");
    if (!item.amount_shannons || BigInt(item.amount_shannons) <= 0n) return sendText(sender, "This listing has no valid CKB price. Please contact the merchant.");
    if (item.payment_hash && item.invoice_reference) return sendText(sender, "Your Fiber invoice is ready:\n" + item.invoice_reference + "\nPayment hash: " + item.payment_hash + "\nAmount: " + item.amount_shannons + " shannons.\nReply *check " + item.id + "* to verify payment.");
    try {
      const invoice = await createFiberInvoice({ amountShannons: BigInt(item.amount_shannons), description: "ALKEBU booking " + item.id, expirySeconds: 900 });
      const expiresAt = new Date(Date.now() + 900_000);
      await pool.query("UPDATE alkebu_booking_requests SET payment_hash = $1, invoice_reference = $2, invoice_expires_at = $3, status = 'AWAITING_PAYMENT', updated_at = now() WHERE id = $4 AND status = 'ACCEPTED'", [invoice.paymentHash, invoice.invoiceAddress, expiresAt, item.id]);
      return sendText(sender, "Your Fiber invoice for *" + item.title + "* is ready.\n\n" + invoice.invoiceAddress + "\n\nAmount: " + invoice.amountShannons + " shannons (CKB).\nExpires: " + expiresAt.toISOString() + "\n\nAfter paying, reply *check " + item.id + "*. ALKEBU confirms only after verifying payment with Fiber.");
    } catch (error) {
      return sendText(sender, "I could not create a Fiber invoice because the configured Fiber node is unavailable. No payment was taken. Please try again later.");
    }
  }
  const checkAction = /^check\s+([0-9a-f-]{36})$/i.exec(text);
  if (checkAction && contact.role === "buyer") {
    const request = await pool.query("SELECT b.id, b.status, b.payment_hash, b.invoice_reference, b.amount_shannons, l.title, b.merchant_phone FROM alkebu_booking_requests b JOIN alkebu_listings l ON l.id = b.listing_id WHERE b.id = $1 AND b.buyer_phone = $2", [checkAction[1], sender]);
    if (!request.rowCount || !request.rows[0].payment_hash) return sendText(sender, "I could not find a Fiber invoice for that booking.");
    const item = request.rows[0];
    try {
      const receipt = await getFiberInvoice(item.payment_hash);
      const invoice = receipt.invoice as any;
      const expectedAmount = "0x" + BigInt(item.amount_shannons).toString(16);
      const invoiceHash = invoice?.data?.paymentHash ?? invoice?.data?.payment_hash;
      if (typeof invoiceHash !== "string" || invoiceHash.toLowerCase() !== item.payment_hash.toLowerCase() || receipt.invoiceAddress !== item.invoice_reference) return sendText(sender, "Fiber invoice verification did not match this booking. Please contact ALKEBU support.");
      if (receipt.status === "Paid") {
        if (String(invoice?.amount).toLowerCase() !== expectedAmount.toLowerCase() || invoice?.currency !== "Fibt") return sendText(sender, "Fiber reported a payment, but its amount or asset did not match. The booking has not been marked paid.");
        await pool.query("UPDATE alkebu_booking_requests SET status = 'PAID', updated_at = now() WHERE id = $1 AND status = 'AWAITING_PAYMENT'", [item.id]);
        await sendText(item.merchant_phone, "Fiber payment verified for *" + item.title + "*. Booking " + item.id + " is paid.");
        return sendText(sender, "Fiber payment verified! Your booking for *" + item.title + "* is now marked PAID.");
      }
      return sendText(sender, "Fiber currently reports this invoice as *" + receipt.status + "*. Your booking is not marked paid. Try *check " + item.id + "* again later.");
    } catch (error) {
      return sendText(sender, "I could not reach Fiber to verify this invoice. Your booking is not marked paid. Please try again.");
    }
  }

  if (message.location?.latitude != null && message.location.longitude != null) {
    await pool.query(
      "UPDATE whatsapp_contacts SET latitude = $2, longitude = $3, location_label = $4, state = CASE WHEN role = 'merchant' THEN 'merchant_home' ELSE 'buyer_home' END WHERE phone_e164 = $1",
      [sender, message.location.latitude, message.location.longitude, [message.location.name, message.location.address].filter(Boolean).join(", ") || null],
    );
    await sendText(sender, "Location saved 📍. " + (contact.role === "merchant"
      ? "Customers can now discover your business nearby. Send *list* to add an offering."
      : "I can now prioritize nearby shops, services and rides. Tell me what you need or send *browse*."));
    return;
  }

  if (message.type === "image" && message.image?.id) {
    await pool.query(
      "UPDATE whatsapp_contacts SET pending_image_media_id = $2 WHERE phone_e164 = $1",
      [sender, message.image.id],
    );
    await sendText(sender, "Picture received 📸. " + (contact.role === "merchant"
      ? "Send *list* with the name of the product or service you want to publish."
      : "I can help you find products and services. Send *browse* or describe what you need."));
    return;
  }

  if (["hi", "hello", "hey", "start", "menu"].includes(command)) {
    await pool.query("UPDATE whatsapp_contacts SET state = 'choose_role' WHERE phone_e164 = $1", [sender]);
    await sendText(sender, "Welcome to *ALKEBU* 🌍\nCommerce Without Borders.\n\nAre you joining as a *merchant* or a *buyer*?\n\nReply *Merchant* to list your products or services.\nReply *Buyer* to discover, shop, book or find a ride.");
    return;
  }

  if (command === "merchant" || command === "seller") {
    await pool.query("UPDATE whatsapp_contacts SET role = 'merchant', state = 'merchant_name' WHERE phone_e164 = $1", [sender]);
    await sendText(sender, "Welcome, merchant! 🏪\nWhat is your business or professional name?");
    return;
  }
  if (command === "buyer" || command === "customer") {
    await pool.query("UPDATE whatsapp_contacts SET role = 'buyer', state = 'buyer_home' WHERE phone_e164 = $1", [sender]);
    await sendText(sender, "Welcome! 🛍️\nTell me what you need, or send *browse* to explore products, services and rides.\n\nShare your WhatsApp location anytime to see nearby options.");
    return;
  }

  if (contact.state === "merchant_name") {
    if (text.length < 2 || text.length > 100) return sendText(sender, "Please send a business or professional name between 2 and 100 characters.");
    await pool.query("UPDATE whatsapp_contacts SET display_name = $2, state = 'merchant_home' WHERE phone_e164 = $1", [sender, text]);
    await pool.query(
      "INSERT INTO merchants (display_name, phone_e164) VALUES ($1, $2) ON CONFLICT (phone_e164) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = now()",
      [text, sender],
    );
    return sendText(sender, `Great, *${text}*! 🎉\n\nSend *list* to publish a product or service.\nSend *location* to share your business location.\nSend *help* to see merchant actions.`);
  }

  if (command === "location" || command === "share location") {
    return sendText(sender, "Use WhatsApp's 📎 attachment menu, choose *Location*, then share your current or business location here.");
  }
  if (command === "help") {
    return sendText(sender, contact.role === "merchant"
      ? "Merchant actions:\n• *list* — add a product or service\n• *location* — share your business location\n• Send a picture to attach it to your next listing\n• *browse* — preview the marketplace"
      : "Buyer actions:\n• *browse* — discover available listings\n• *location* — share your location\n• Ask me naturally for a product, service, shop or ride.");
  }


  if (contact.state === "buyer_selected_listing" && contact.role === "buyer" && !["browse", "shops", "services", "rides", "help", "location"].includes(command)) {
    const selected = await pool.query("SELECT id, title, kind, price_display FROM alkebu_listings WHERE is_active = true AND title ILIKE $1 ORDER BY created_at DESC LIMIT 1", [text]);
    if (!selected.rowCount) return sendText(sender, "I could not match that listing. Reply with its exact name, or send *browse*.");
    await pool.query("UPDATE whatsapp_contacts SET selected_listing_id = $2, state = 'buyer_confirm_listing' WHERE phone_e164 = $1", [sender, selected.rows[0].id]);
    return sendText(sender, "You selected *" + selected.rows[0].title + "* (" + selected.rows[0].kind + ") for " + (selected.rows[0].price_display ?? "a price to be confirmed") + ".\nReply *book* to send a booking request, or *cancel*.");
  }
  if (contact.state === "buyer_confirm_listing" && contact.role === "buyer") {
    if (command === "cancel") {
      await pool.query("UPDATE whatsapp_contacts SET selected_listing_id = NULL, state = 'buyer_home' WHERE phone_e164 = $1", [sender]);
      return sendText(sender, "Selection cancelled. Send *browse* or tell me what you need.");
    }
    if (["book", "buy", "confirm"].includes(command)) {
      const listing = await pool.query("SELECT id, merchant_phone, title, kind, price_display, price_shannons FROM alkebu_listings WHERE id = (SELECT selected_listing_id FROM whatsapp_contacts WHERE phone_e164 = $1) AND is_active = true", [sender]);
      if (!listing.rowCount) return sendText(sender, "That listing is no longer available. Send *browse* to see current options.");
      const item = listing.rows[0];
      const booking = await pool.query("INSERT INTO alkebu_booking_requests (listing_id, buyer_phone, merchant_phone, status, amount_shannons) VALUES ($1, $2, $3, 'REQUESTED', $4) RETURNING id", [item.id, sender, item.merchant_phone, item.price_shannons]);
      await pool.query("UPDATE whatsapp_contacts SET selected_listing_id = NULL, state = 'buyer_home' WHERE phone_e164 = $1", [sender]);
      await sendText(sender, "Your request for *" + item.title + "* has been sent to the merchant. This is a booking request, not a completed purchase. The merchant must confirm availability before Fiber payment.");
      await sendText(item.merchant_phone, "New ALKEBU booking request.\n" + item.title + "\nBuyer: " + sender + "\nRequest ID: " + booking.rows[0].id + "\nReply *accept " + booking.rows[0].id + "* or *decline " + booking.rows[0].id + "*.");
      return;
    }
    return sendText(sender, "Reply *book* to send this request or *cancel* to choose something else.");
  }

  if (command === "browse" || command === "shops" || command === "services" || command === "rides") {
    const kind = command === "rides" ? "ride" : command === "services" ? "service" : null;
    const result = await pool.query(
      "SELECT title, description, price_display, kind, location_label, service_area, CASE WHEN $2::float8 IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL THEN 6371 * acos(LEAST(1, GREATEST(-1, sin(radians($2)) * sin(radians(latitude)) + cos(radians($2)) * cos(radians(latitude)) * cos(radians(longitude) - radians($3))))) ELSE NULL END AS distance_km FROM alkebu_listings WHERE is_active = true AND ($1::text IS NULL OR kind = $1) ORDER BY CASE WHEN $2::float8 IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL THEN 0 ELSE 1 END, distance_km NULLS LAST, created_at DESC LIMIT 8",
      [kind, contact.latitude ?? null, contact.longitude ?? null],
    );
    if (!result.rowCount) return sendText(sender, "I don't have published listings in that category yet. Tell me what you're looking for and I'll help you refine the request. Merchants can join by sending *Merchant*.");
    const lines = result.rows.map((item: any, index: number) => `${index + 1}. *${item.title}* — ${item.price_display ?? "Contact for price"}\n   ${item.description ?? ""}${item.location_label ? "\n   📍 " + item.location_label : ""}${item.service_area ? "\n   🌍 Serves: " + item.service_area : ""}${item.distance_km != null ? "\n   📏 " + Number(item.distance_km).toFixed(1) + " km away" : ""}`);
    await pool.query("UPDATE whatsapp_contacts SET state = 'buyer_selected_listing' WHERE phone_e164 = $1", [sender]);
    return sendText(sender, "Here are some ALKEBU listings:\n\n" + lines.join("\n\n") + "\n\nReply with the exact listing name to view it and request a booking.");
  }

  if (contact.role === "merchant") {
    if (command === "list") {
      await pool.query("UPDATE whatsapp_contacts SET state = 'listing_kind' WHERE phone_e164 = $1", [sender]);
      return sendText(sender, "Let's publish an offering. Is it a *product*, *service* or *ride*?");
    }
    if (contact.state === "listing_kind") {
      const kind = command.replace(/[^a-z]/g, "");
      if (!["product", "service", "ride"].includes(kind)) return sendText(sender, "Choose one: *product*, *service* or *ride*.");
      await pool.query("UPDATE whatsapp_contacts SET draft_listing_kind = $2, state = 'listing_title' WHERE phone_e164 = $1", [sender, kind]);
      return sendText(sender, "What is the name of this " + kind + "?");
    }
    if (contact.state === "listing_title") {
      if (text.length < 2 || text.length > 120) return sendText(sender, "Please send a name between 2 and 120 characters.");
      await pool.query("UPDATE whatsapp_contacts SET draft_listing_title = $2, state = 'listing_description' WHERE phone_e164 = $1", [sender, text]);
      return sendText(sender, "Describe it in a few words. Include what customers should know.");
    }
    if (contact.state === "listing_description") {
      await pool.query("UPDATE whatsapp_contacts SET draft_listing_description = $2, state = 'listing_service_area' WHERE phone_e164 = $1", [sender, text.slice(0, 1000)]);
      return sendText(sender, "Where do you serve or deliver? Send a city and country, a region, or *Worldwide*. Reply *skip* if this does not apply.");
    }
    if (contact.state === "listing_service_area") {
      const serviceArea = command === "skip" ? null : text.trim().slice(0, 160);
      await pool.query("UPDATE whatsapp_contacts SET draft_service_area = $2, state = 'listing_price' WHERE phone_e164 = $1", [sender, serviceArea]);
      return sendText(sender, "What is your price in *CKB*? Send a number, for example *2.5*. Fiber Network is ALKEBU's only payment method.");
    }
    if (contact.state === "listing_price") {
      const match = /^(\d{1,10})(?:\.(\d{1,8}))?$/.exec(text);
      if (!match) return sendText(sender, "Enter a valid CKB amount, for example *2.5* or *0.25*.");
      const shannons = (BigInt(match[1]) * 100_000_000n + BigInt((match[2] ?? "").padEnd(8, "0") || "0")).toString();
      if (BigInt(shannons) <= 0n) return sendText(sender, "Price must be greater than zero CKB.");
      const saved = await pool.query(
        "INSERT INTO alkebu_listings (merchant_phone, kind, title, description, service_area, price_display, price_shannons, image_media_id, latitude, longitude, location_label) SELECT phone_e164, draft_listing_kind, draft_listing_title, draft_listing_description, draft_service_area, $2, $3, pending_image_media_id, latitude, longitude, location_label FROM whatsapp_contacts WHERE phone_e164 = $1 RETURNING title, kind, service_area",
        [sender, text + " CKB", shannons],
      );
      await pool.query("UPDATE whatsapp_contacts SET state = 'merchant_home', draft_listing_kind = NULL, draft_listing_title = NULL, draft_listing_description = NULL, draft_service_area = NULL, pending_image_media_id = NULL WHERE phone_e164 = $1", [sender]);
      return sendText(sender, "Published *" + saved.rows[0].title + "* as a " + saved.rows[0].kind + "! 🎉\nPrice: " + text + " CKB\nPayment method: Fiber Network only.\n\nSend *list* to add another offering or *location* to share your business location.");
    }
    return sendText(sender, "Welcome back! Send *list* to add an offering, *location* to share your location, or *help* for commands.");
  }

  const searchTerm = text.slice(0, 120);
  if (searchTerm) {
    const result = await pool.query(
      "SELECT title, description, price_display, kind, location_label FROM alkebu_listings WHERE is_active = true AND (title ILIKE $1 OR description ILIKE $1) ORDER BY created_at DESC LIMIT 6",
      [`%${searchTerm.replace(/[%_]/g, "\\$&")}%`],
    );
    if (result.rowCount) {
      const lines = result.rows.map((item: any, index: number) => `${index + 1}. *${item.title}* (${item.kind}) — ${item.price_display ?? "Contact for price"}${item.location_label ? " · " + item.location_label : ""}`);
      return sendText(sender, "I found these possible matches:\n\n" + lines.join("\n") + "\n\nTell me which one you want to know more about.");
    }
  }
  return sendText(sender, "I'm ALKEBU Assistant 🤖. Tell me what you need — a product, local service, shop, professional or ride — and I'll help you find it. You can also send *browse*.");
}
