# ALKEBU Fiber checkout backend

## Checkout contract

- `POST /api/v1/orders`: create an order from store slug, customer details, product IDs and quantities. The API must calculate prices from PostgreSQL and check stock inside a transaction. Require an `Idempotency-Key` header.
- `POST /api/v1/checkout/:token/fiber-invoice`: create or return the Fiber testnet invoice for an order.
- `GET /api/v1/checkout/:token`: poll the receiving Fiber node. Only mark an order paid after Fiber reports `Paid` and the invoice hash, amount, and testnet currency match the persisted payment.
- Checkout tokens should be 256-bit random values; store only their SHA-256 hashes. Expire tokens after 30 minutes.

## CKB-only MVP pricing

The store `base_currency` and product `currency` must be `CKB`, product `asset_id` must be `CKB`, and `price_minor` must represent integer shannons (1 CKB = 100,000,000 shannons). Do not convert fiat currencies without an explicit rate source and pricing policy.

## Configuration and operational boundaries

Apply migration 0003 after the existing migrations. Configure `DATABASE_URL`, `FIBER_NETWORK=testnet`, and a private `FIBER_NODE_URL` on the API service. Never expose Fiber RPC publicly.

Inventory reservation needs a scheduled expiry/release worker to restore stock for abandoned checkouts. The API, database, Fiber node, and an end-to-end testnet payment are not yet deployed/verified. A shared receiver node is platform custody, not merchant-direct settlement.

Official SDK reference: https://www.fiber.world/docs/build/sdk/js
Official invoice guide: https://www.fiber.world/docs/concept/payments/invoice-guide
