# ALKEBU Fiber checkout backend

## Checkout contract

- `POST /api/v1/orders`: create an order from store slug, customer details, product IDs and quantities. The API must calculate prices from PostgreSQL and check stock inside a transaction. Require an `idempotencyKey` value in the JSON request body.
- `POST /api/v1/checkout/:token/fiber-invoice`: create or return the Fiber testnet invoice for an order.
- `GET /api/v1/checkout/:token`: poll the receiving Fiber node. Only mark an order paid after Fiber reports `Paid` and the invoice hash, amount, and testnet currency match the persisted payment.
- Checkout tokens should be 256-bit random values; store only their SHA-256 hashes. Expire tokens after 30 minutes.

## CKB-only MVP pricing

The store `base_currency` and product `currency` must be `CKB`, product `asset_id` may be `CKB` or null (native CKB), and `price_minor` must represent integer shannons (1 CKB = 100,000,000 shannons). Do not convert fiat currencies without an explicit rate source and pricing policy.

## Configuration and operational boundaries

Apply migration 0003 after the existing migrations. Configure `DATABASE_URL`, `FIBER_NETWORK=testnet`, and a private `FIBER_NODE_URL` on the API service. Never expose Fiber RPC publicly.

Inventory reservation needs a scheduled expiry/release worker to restore stock for abandoned checkouts. The API, database, Fiber node, and an end-to-end testnet payment are not yet deployed/verified. A shared receiver node is platform custody, not merchant-direct settlement.

Official SDK reference: https://www.fiber.world/docs/build/sdk/js
Official invoice guide: https://www.fiber.world/docs/concept/payments/invoice-guide


## Implemented API surface

The API now exposes these public checkout endpoints. They are not yet live because the API service and PostgreSQL database have not been deployed.

- `POST /api/v1/orders` — validates store/product IDs, recalculates totals from PostgreSQL, checks CKB pricing and stock, reserves stock, and returns a one-time 256-bit checkout token. The raw token is never stored; only its SHA-256 hash is persisted.
- `POST /api/v1/checkout/:token/fiber-invoice` — creates a CKB testnet invoice from the server-calculated order total. The checkout token is the capability credential.
- `GET /api/v1/checkout/:token` — checks the invoice with the receiving Fiber node and only changes the order to `PAID` after the node reports `Paid` and the invoice hash, address, amount, and `Fibt` currency match the stored payment.

Example order request:

```json
{
  "storeSlug": "northstar-market",
  "idempotencyKey": "checkout-2026-000001",
  "customer": { "name": "Sample Customer", "email": "customer@example.com" },
  "items": [{ "productId": "PRODUCT_UUID", "quantity": 1 }]
}
```

The API currently supports native CKB prices only. Product `price_minor` values are shannons (1 CKB = 100,000,000 shannons). It does not convert fiat prices or accept UDTs.

Abandoned checkout stock is released lazily when checkout/order API traffic runs after expiry. A scheduled worker is still needed for timely cleanup when the API is idle. Payment invoice creation is guarded by a unique payment-per-order row; a concurrent invoice request may receive a conflict and should retry. These routes still require build/typecheck and integration testing against PostgreSQL and a real Fiber testnet node before production use.
