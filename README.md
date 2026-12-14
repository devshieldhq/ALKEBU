# ALKEBU

**Commerce Without Borders.**

ALKEBU is a global, AI-powered conversational commerce platform. It helps customers discover products, place orders, and pay through familiar messaging experiences, with Fiber Network payments as a first-class payment rail.

> Status: early MVP foundation. Payment and messaging integrations are deliberately isolated behind adapters and must be configured against official provider documentation before production use.

## Product direction

- WhatsApp-first customer and merchant conversations.
- A shared commerce core for stores, catalogues, carts, orders, and inventory.
- Fiber payment checkout with server-side verification before an order is marked paid.
- A lightweight web experience for merchant operations and secure checkout.
- International by design: no country, currency, merchant category, or asset is hardcoded into the domain model.

## Repository layout

```text
apps/
  api/       Fastify API
  web/       Next.js web app
packages/
  shared/    Shared domain types and validation
database/
  schema.sql
docs/
  ARCHITECTURE.md
```

## Requirements

- Node.js 20+
- npm 10+
- PostgreSQL 16+

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

The workspace scripts are added as each application foundation lands. Configure credentials locally; never commit real secrets.

## Current MVP sequence

1. Commerce API and persistence foundation.
2. Store catalogue, cart, and order lifecycle.
3. Fiber Testnet invoice creation and authoritative payment verification.
4. WhatsApp Cloud API webhook and messaging adapter.
5. Merchant workspace, customer checkout, tests, and hosted demo.

## Payment safety

An order is never considered paid because a customer shares a screenshot or a client-side page says so. The backend must verify the payment against the configured Fiber integration, including invoice reference, amount, asset, recipient, and final payment state. Webhook/event processing must be idempotent.

## License

MIT
