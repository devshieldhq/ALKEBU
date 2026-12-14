# ALKEBU Fiber payments (MVP foundation)

ALKEBU uses the official `@ckb-ccc/fiber` JavaScript SDK. The dependency is pinned to the version currently shown by the Fiber JavaScript SDK documentation so SDK changes cannot silently alter the integration.

## Current scope

- Server-side SDK adapter for creating ordinary Fiber invoices.
- Server-side invoice status lookup by payment hash.
- Node connectivity check.
- Testnet-only guard: the adapter refuses to initialize unless `FIBER_NETWORK=testnet`.
- CKB testnet invoices only in this first slice. UDT support is a follow-up once asset metadata and decimal handling are modeled explicitly.

## Configuration

Set these on the API service:

- `FIBER_NETWORK=testnet`
- `FIBER_NODE_URL`: private RPC endpoint for a Fiber node running on CKB testnet.

Do not expose the Fiber node RPC to the public internet. Put it on a private network and allow access only from the ALKEBU API. Never put node credentials in browser code. The current SDK adapter does not assume an undocumented authentication header; if the chosen node gateway requires one, add and test that transport explicitly before deployment.

## Invoice flow

1. Create the customer order and persist its server-calculated total.
2. Convert the CKB amount to shannons (1 CKB = 100,000,000 shannons).
3. Call `createFiberInvoice({ amountShannons, description })`.
4. Persist the invoice address and payment hash against the order.
5. Poll `getFiberInvoice(paymentHash)` from the server.
6. Mark the payment and order paid only when the receiver node reports `Paid`, after checking the returned invoice identity and expected amount against the persisted order.

The adapter deliberately does not mark orders paid, accept client-supplied amounts, or expose a public checkout endpoint. Those belong in the transactional checkout service and must be added with order capability tokens and idempotency before public use.

## Important deployment boundary

This code is an integration foundation, not a live payment deployment. ALKEBU does not yet have a configured Fiber node, testnet wallet/funds, API hosting, or database deployment. The current Render service hosts only the web app. No real payment has been sent or verified.

For a production merchant marketplace, payment receiving identity and settlement must be merchant-controlled or explicitly delegated. A shared platform node would be platform custody and must never be presented as direct merchant settlement.

## References

- Fiber JavaScript SDK: https://www.fiber.world/docs/build/sdk/js
- Fiber invoice guide: https://www.fiber.world/docs/concept/payments/invoice-guide
