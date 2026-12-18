# ALKEBU

**Commerce Without Borders.**

ALKEBU is a conversational commerce concept for discovering products, services and rides, with a buyer experience and merchant operations designed to work across messaging and web channels.

## Public browser demo

- **Website:** https://alkebu-demo.onrender.com
- **Interactive marketplace:** https://alkebu-demo.onrender.com/simulator
- **Buyer experience:** https://alkebu-demo.onrender.com/simulator?role=buyer
- **Merchant experience:** https://alkebu-demo.onrender.com/simulator?role=merchant

The browser simulator is the primary public demonstration. It includes sample products, services and rides, search and category filters, a buyer cart, demo order requests, merchant listing creation, and accept/decline actions.

### Demo boundaries

- Listings created by a visitor are stored in that browser's local storage.
- Demo orders and merchant responses exist only in the current browser session.
- Sample prices are illustrative CKB amounts, not live quotes.
- Checkout in the marketplace is a preview only. It does not create a Fiber invoice, request funds, or mark an order paid.
- No real customer, merchant, order, booking, or payment records are created by the browser demo.

The legacy `/demo` and merchant entry routes redirect to the primary simulator so visitors use one consistent marketplace experience.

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
apps/web/       Next.js public website and browser simulator
database/       PostgreSQL schema and migrations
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
