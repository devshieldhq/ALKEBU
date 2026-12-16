# ALKEBU

**Commerce Without Borders.**

ALKEBU is a WhatsApp-first global commerce assistant. Buyers discover products, services, shops and rides through conversation. Merchants onboard and manage their offerings through WhatsApp. Location sharing helps surface nearby options while international discovery remains available.

**Fiber Network is the only payment method in this MVP.** Checkout must create a Fiber invoice and verify payment with the configured Fiber node before an order is marked paid. No alternative payment provider is enabled.

> Status: WhatsApp webhook and conversational onboarding foundation are being implemented. The hosted web demo remains a demonstration, not a live WhatsApp commerce service. A live bot requires Meta WhatsApp Cloud API credentials, a verified webhook subscription, database migrations and a reachable trusted Fiber node.

## Product experience

- A person messages the ALKEBU WhatsApp number and chooses Merchant or Buyer.
- Merchants register their business or professional identity, share location, and publish products, services or rides.
- Buyers browse listings, share location for nearby discovery, or describe what they need to the ALKEBU Assistant.
- Product photos and WhatsApp location messages are accepted by the bot foundation.
- Fiber Network is the only payment rail. A payment is confirmed only by backend verification against Fiber.

## WhatsApp API setup

Configure these environment variables on the API service:

- `WHATSAPP_API_VERSION`
- `WHATSAPP_PHONE_NUMBER_ID`
- `WHATSAPP_ACCESS_TOKEN`
- `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
- `WHATSAPP_APP_SECRET`

Set the Meta webhook callback URL to `https://YOUR_API_HOST/api/v1/whatsapp/webhook`, subscribe to the `messages` field, and use the same verify token. Keep the app secret and access token private.

Apply the SQL migration in `database/migrations/0004_whatsapp_first_marketplace.sql` to the PostgreSQL database before enabling the webhook.

### Local conversation simulator

With `NODE_ENV=development` and the API database configured, send a simulated WhatsApp text event to `POST /api/v1/whatsapp/dev/message`:

```json
{"phone":"+254700000001","text":"hello"}
```

The endpoint returns ALKEBU's reply without contacting Meta. It also accepts `location` (latitude/longitude/name/address) and `imageMediaId` payloads to exercise those conversation branches. This route is registered only in development or test mode. It is not available in production.

## Fiber payments

Fiber is the only supported payment method. The API must connect to a trusted private Fiber node on CKB Testnet. Never expose a local Fiber RPC port publicly. An order must not be marked paid based on screenshots, customer claims or client-side state. Verify invoice identity, amount, asset and paid state server-side.

The ALKEBU Fiber SDK adapter has previously been tested locally for node-info, invoice creation and invoice lookup. Channel opening and settlement remain unverified; no successful settlement is claimed.

**Current Fiber setup and implementation notes:** [docs/fiber-testnet-progress.md](docs/fiber-testnet-progress.md). This records the verified Windows v0.10.1 node, separate v0.11.0-rc1 Hosted LSP installation, Biscuit CLI build blocker, wallet database foundation, and the remaining end-to-end milestones. No node secrets or private keys are stored in the repository.

## Web demo

[Open the ALKEBU demo](https://alkebu-demo.onrender.com/demo) · [Visit the landing page](https://alkebu-demo.onrender.com)

The website is the public introduction and demonstration surface. WhatsApp is the intended primary customer and merchant experience.

## Repository layout

```text
apps/api/       Fastify API, WhatsApp webhook and Fiber integration
apps/web/       Next.js public website and demo
database/       PostgreSQL schema and migrations
docs/           Setup, operations and integration notes
packages/       Shared domain types
```

## Local development

Requirements: Node.js 22, npm and PostgreSQL 16+.

```bash
npm install
cp .env.example .env
npm run dev
```

Never commit real credentials or customer private keys.
