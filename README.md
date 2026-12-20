# ALKEBU

**Commerce Without Borders.**

ALKEBU is a marketplace prototype for finding products, services and rides. The current public build runs in a browser; WhatsApp support and production order handling are still being developed.

## Public browser demo

- **Website:** https://alkebu-demo.onrender.com
- **Interactive marketplace:** https://alkebu-demo.onrender.com/simulator
- **Buyer experience:** https://alkebu-demo.onrender.com/simulator?role=buyer
- **Merchant experience:** https://alkebu-demo.onrender.com/simulator?role=merchant

The simulator is the main way to try ALKEBU. Visitors can browse sample products, services and rides, search and filter listings, add items to a cart, send demo requests, and switch to a merchant view to publish sample offers and respond to requests.

### Demo boundaries

- Listings created by a visitor are stored in that browser's local storage.
- Demo orders and merchant responses exist only in the current browser session.
- Sample prices are illustrative CKB amounts, not live quotes.
- Checkout in the marketplace is a preview only. It does not create a Fiber invoice, request funds, or mark an order paid.
- No real customer, merchant, order, booking, or payment records are created by the browser demo.

The older `/demo` and merchant entry routes redirect to the simulator.

## Fiber payments

**Fiber Network is the intended and only payment rail for this MVP.** The separate Fiber sandbox can request testnet invoices from a configured Fiber node and query invoice status. That engineering sandbox is not connected to the browser marketplace checkout.

Channel opening and end-to-end buyer-to-merchant settlement remain unverified. Never treat screenshots, customer claims, redirects, or browser state as proof of payment. A production order may be marked paid only after the backend verifies invoice identity, amount, asset and settlement with the trusted Fiber node.

No real funds should be sent through the demo.

## WhatsApp channel

The WhatsApp Business account is currently restricted by Meta and requires business verification. The WhatsApp bot is therefore paused. The public browser demo is developed independently and does not require WhatsApp registration.

When WhatsApp is available, the API webhook and conversational onboarding foundation can connect to the same commerce core. Keep all Meta access tokens and app secrets private.

## Repository layout

```text
apps/api/       Fastify API, WhatsApp webhook and Fiber integration
apps/web/       Next.js website and browser simulator
database/       PostgreSQL schema and migrations
docs/           Architecture, Fiber and WhatsApp setup notes
public/         Brand assets
```

## Local development

Requirements: Node.js 22, npm and PostgreSQL 16+.

```bash
npm install
cp .env.example .env
npm run dev
```

Never commit real credentials or customer private keys.
