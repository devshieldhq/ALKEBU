# ALKEBU

**Commerce Without Borders.**

ALKEBU is a global, AI-powered conversational commerce platform. It helps customers discover products, place orders, and pay through familiar messaging experiences, with Fiber Network payments as a first-class payment rail.

> Status: interactive product demo and early MVP foundation. The hosted judge sandbox uses sample products and creates demo-only orders. It does not initiate or claim real Fiber payments. The ALKEBU Fiber SDK adapter has been verified locally against a Fiber Testnet node for node-info, invoice creation, and invoice lookup. Channel opening and payment settlement remain unverified.

## Try the judge demo

**[Open the live ALKEBU demo](https://alkebu-demo.onrender.com/demo)** · [Visit the landing page](https://alkebu-demo.onrender.com)

Choose **Try the live demo**, or visit `/demo` directly.

1. Browse the Northstar Market sample catalogue.
2. Search or filter products; try the assistant prompts.
3. Add products and adjust quantities in your cart.
4. Continue to checkout and enter sample details.
5. Create a sandbox order and inspect its demo-only payment status.

The demo is deliberately transparent: no real charge is made and no Fiber settlement is claimed.

## Fiber integration verification

The ALKEBU API adapter in `apps/api/src/fiber.ts` has been exercised against a local Fiber v0.10.1 CKB Testnet node:

- SDK node-info request succeeded.
- ALKEBU created a real Testnet invoice; Fiber returned a `fibt` invoice address and payment hash.
- ALKEBU retrieved that invoice and Fiber reported `Open`.

A channel was not opened and no payment was settled. The test wallet balance was zero for the Fiber node's reported funding lock argument, and the available CLI keystore account did not match that lock argument. See [Fiber integration and test notes](docs/FIBER_PAYMENTS.md) for the verified commands, deployment boundary, and next steps.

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
  web/       Next.js web app and interactive judge demo
packages/
  shared/    Shared domain types and validation
database/
  schema.sql
docs/
  ARCHITECTURE.md
  FIBER_PAYMENTS.md
```

## Requirements

- Node.js 22
- npm
- PostgreSQL 16+ for the persistent commerce API

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

Then open `http://localhost:3000/demo`.

Configure credentials locally; never commit real secrets. For local Fiber adapter checks, see [docs/FIBER_PAYMENTS.md](docs/FIBER_PAYMENTS.md).

## MVP sequence

1. Interactive judge sandbox with catalogue, cart, and demo order.
2. Commerce API and persistent inventory/order lifecycle.
3. Fiber Testnet invoice creation and authoritative payment verification.
4. WhatsApp Cloud API webhook and messaging adapter.
5. Merchant workspace, end-to-end tests, and hosted demo.

## Payment safety

An order is never considered paid because a customer shares a screenshot or a client-side page says so. The backend must verify the payment against the configured Fiber integration, including invoice reference, amount, asset, recipient, and final payment state. Webhook/event processing must be idempotent. Never store customer private keys.

## License

MIT
