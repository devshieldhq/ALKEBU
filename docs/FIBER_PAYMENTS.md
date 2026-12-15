# ALKEBU Fiber checkout integration

## Current verified status

The Fiber SDK adapter is implemented in `apps/api/src/fiber.ts` using `@ckb-ccc/fiber`.

The following checks were run against a locally running Fiber v0.10.1 node on CKB Testnet:

| Check | Result |
|---|---|
| Fiber node startup | Passed |
| Fiber peer discovery | Four peer records reported by the node |
| ALKEBU SDK connection and node-info request | Passed; SDK returned version `0.10.1` and peer count `0x4` |
| Invoice creation through ALKEBU adapter | Passed; Fiber returned a `fibt` invoice and payment hash |
| Invoice lookup through ALKEBU adapter | Passed; the matching invoice was returned with status `Open` |
| Channel opening | Not completed; no channel is open |
| Payment settlement / routing | Not tested; no settled payment is claimed |

These are real Testnet node and SDK calls, not mocked invoice responses. The invoice test proves invoice creation and lookup only. It does not prove channel liquidity, routing, or settlement.

## Checkout API

- `POST /api/v1/orders`: creates an order using server-side product pricing and stock checks in PostgreSQL. The request requires an idempotency key.
- `POST /api/v1/checkout/:token/fiber-invoice`: creates or returns a Fiber Testnet invoice for the order.
- `GET /api/v1/checkout/:token`: checks the invoice with the configured Fiber node. An order may be marked paid only after Fiber reports `Paid` and the invoice hash, address, amount, and currency match the persisted payment.

Checkout tokens are random capability credentials; only their SHA-256 hashes are stored. Product prices for this MVP are native CKB shannons (1 CKB = 100,000,000 shannons). Fiat conversion and UDT pricing are not implemented.

## Local Testnet configuration

Run a Fiber Testnet node locally and keep its RPC endpoint private. The tested local configuration used:

- Fiber RPC: `http://127.0.0.1:8227`
- CKB Testnet RPC: `https://testnet.ckbapp.dev/`
- `FIBER_NETWORK=testnet`
- `FIBER_NODE_URL=http://127.0.0.1:8227`

The ALKEBU adapter must never expose Fiber RPC to the public internet. Do not commit wallet files, private keys, node databases, access tokens, or local environment files.

Example local adapter checks (run from the repository root after dependencies are installed and the Fiber node is running):

```cmd
set FIBER_NETWORK=testnet
set FIBER_NODE_URL=http://127.0.0.1:8227
node --import tsx --input-type=module -e "import { checkFiberNode } from './apps/api/src/fiber.ts'; console.log(await checkFiberNode())"
```

Create a small Testnet invoice through the ALKEBU adapter:

```cmd
node --import tsx --input-type=module -e "import { createFiberInvoice } from './apps/api/src/fiber.ts'; console.log(await createFiberInvoice({ amountShannons: 1000n, description: 'ALKEBU checkout integration test', expirySeconds: 900 }))"
```

Retrieve it using the payment hash returned by the create call:

```cmd
node --import tsx --input-type=module -e "import { getFiberInvoice } from './apps/api/src/fiber.ts'; console.log(await getFiberInvoice('0x<PASTE_TEST_INVOICE_PAYMENT_HASH>'))"
```

The observed invoice status was `Open`. Use a newly created invoice and its actual returned payment hash when repeating the test; never paste private keys or secrets into commands shared in issue trackers or chat.

## Channel funding and settlement limitations

No channel was opened during the documented test. The local CKB wallet balance query returned `0.0 CKB` for the lock argument reported by the Fiber node, and the available CKB CLI keystore account was found to have a different lock argument. Therefore channel funding could not safely proceed. Do not infer channel readiness from peer discovery or invoice creation.

Before attempting a channel:
1. Identify the exact funding lock script/key configured in the running Fiber node.
2. Confirm the corresponding Testnet wallet address and balance using a CKB Testnet RPC.
3. Confirm the target peer is connected and determine its channel funding requirements.
4. Fund only with Testnet CKB and preserve the ability to sign for the funding lock script.
5. Open the channel, wait for it to become ready, then test an actual payment and verify final settlement from Fiber.

The public Testnet RPC used by CKB CLI was `https://testnet.ckbapp.dev/`. A CKB CLI command can specify it globally, for example:

```cmd
ckb-cli.exe --url https://testnet.ckbapp.dev/ wallet get-capacity --lock-arg 0x<LOCK_ARGUMENT>
```

A zero balance or mismatched lock argument is a funding blocker, not evidence that the Fiber SDK adapter is broken.

## Deployment boundary

The hosted ALKEBU web demo is a sandbox and does not claim to initiate real Fiber payments. The hosted API's database readiness check has returned ready, but a Fiber node is not configured for the hosted API in the verified deployment state. The local Testnet SDK checks above are separate from hosted checkout execution.

To enable hosted invoice creation, deploy a secured, reachable Fiber node endpoint for the API and configure `FIBER_NETWORK=testnet` and `FIBER_NODE_URL` on the API service. Do not expose unauthenticated Fiber RPC publicly. Then test the full order, invoice, and payment lifecycle against the deployed database and Fiber node.

## Security

- Keep Fiber RPC private; do not bind it to an unrestricted public interface.
- Never commit private keys, exported keystores, node data, RPC tokens, or `.env` files.
- Use Testnet only for this MVP.
- Never mark an order paid from a screenshot, client-side state, or an unverified callback.
- Verify payment hash, amount, currency, recipient/invoice identity, and final Fiber status server-side.
