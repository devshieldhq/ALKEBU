# ALKEBU Architecture

## Guiding principle

One commerce domain, multiple conversation channels, and pluggable payment rails. WhatsApp is the first channel. Fiber is the first payment integration. Neither is allowed to leak provider-specific concepts into the core order model.

## Runtime components

- **Web app:** merchant workspace, public store pages, and hosted checkout.
- **API:** authentication, store/catalogue, inventory, carts, orders, payment orchestration, webhooks, and reporting.
- **Conversation adapters:** WhatsApp Cloud API first; future adapters can map Telegram or web chat events into the same application commands.
- **AI orchestration:** intent extraction and tool selection. The model may request domain operations but cannot invent prices, stock, permissions, order state, or payment success.
- **Persistence:** PostgreSQL with merchant-scoped authorization and auditable state changes.
- **Fiber adapter:** isolates Fiber SDK/node interactions from business logic.

## Payment lifecycle

`CREATED → INVOICE_GENERATED → AWAITING_PAYMENT → PAID`

Terminal alternatives: `EXPIRED`, `FAILED`, `CANCELLED`.

The API must verify a payment using the configured Fiber node/service and authoritative network state. Verification must check the unique invoice/reference, expected amount, asset, receiver, and final settlement status. Process events idempotently. Only a verified backend result can transition an order to `PAID`.

Do not accept screenshots, browser redirects, or AI-generated statements as proof of payment. Never store customer private keys.

## Security boundaries

- Verify Meta webhook signatures before processing inbound messages.
- Keep Fiber node credentials and provider tokens server-side.
- Enforce merchant/store ownership on every write and read.
- Use idempotency keys for order and payment creation.
- Validate all external payloads and record security-relevant events.
- Require explicit confirmation for irreversible merchant actions.
- Keep secrets out of source control and logs.

## Integration rule

Before implementing Fiber calls, verify the current official Fiber SDK, testnet configuration, node requirements, invoice/payment APIs, and supported asset identifiers. Do not guess package names or method signatures. Build the adapter contract first, then implement against verified documentation.
