# ALKEBU Fiber wallet integration

## Product behavior

Every verified buyer or merchant account gets one independent Fiber Hosted LSP tenant. The wallet is managed from the ALKEBU web app. Users must never install or operate `fnn`, manage a Fiber node, or receive an operator credential.

The wallet signing identity and signing state belong to the user's browser storage. ALKEBU's API authenticates the account, submits the SDK-generated signed tenant-registration proof with the server-only LSP operator token, and links the returned tenant ID to that account. The API must never generate or store a user's root private key, channel signing keys, recovery backup, or tenant access token.

## Important address terminology

A Hosted LSP tenant has a stable wallet identity/public key. It is not a reusable payment invoice. To receive a payment, the wallet opens a ready channel and creates a new invoice for the amount and expiry. The invoice is what the payer scans, copies, or opens. ALKEBU may show the stable public wallet identity as the account's Fiber ID, and a fresh invoice/QR for each requested payment.

## Buyer and merchant account coverage

Both account types use the same wallet lifecycle but remain separate ALKEBU identities and database records:

| Account | Authenticated wallet API | Portal |
| --- | --- | --- |
| Buyer | `/api/v1/buyer/wallets/*` | `/buyer/wallet` |
| Merchant | `/api/v1/wallets/*` | `/merchant/wallet` |

The API registers buyer and merchant routes independently with their respective authentication guards. A buyer's wallet lookup and Hosted LSP registration are scoped to the buyer identity; a merchant cannot access that wallet by changing a URL, and vice versa. Both portals use the shared wallet UI, which displays the Hosted LSP tenant ID and invoice public key only after the API has stored confirmed registration metadata.

## Signup and wallet lifecycle

1. User completes ALKEBU WhatsApp OTP signup/login.
2. In the browser, initialize `fiber-lsp-sdk` with persistent, per-account browser storage and a trusted CKB chain adapter.
3. Call SDK `setup()`. The SDK creates/restores the root signer and generates the registration proof locally.
4. The SDK sends that proof to the authenticated ALKEBU `/lsp/register` endpoint. If the account has no wallet row yet, the API creates one from the public root key in the signed proof. The Hosted LSP validates the signature, the API binds the returned tenant to the authenticated buyer/merchant, stores only the tenant ID and public metadata, and returns the tenant credential to the SDK.
5. Persist SDK tenant/session state in browser storage. Restore it on subsequent logins in the same browser profile.
6. Before enabling send/receive, open a private channel with an approved funding wallet, independently verify the funding proposal and on-chain transaction, and wait for channel readiness.
7. Receive: create an invoice from the ready channel and show its invoice/QR/share action. Confirm receipt only after the SDK reports a completed `Paid` invoice.
8. Send: scan/paste an invoice, show recipient, amount and fee, request user confirmation, pay it, and show success only after completed `Success` status.
9. Add funds: this is not a generic Fiber invoice operation. It requires an explicit CKB funding source and a verified on-chain channel top-up/deposit flow. Never display a fake balance or mark a top-up complete before chain verification.

## Current implementation boundary

- API account authentication and buyer/merchant wallet routes exist, including separate buyer and merchant Hosted LSP registration endpoints.
- The shared buyer/merchant wallet portal displays stored Hosted LSP tenant metadata when registration has actually succeeded.
- The API has a Hosted LSP registration proxy and tenant metadata columns.
- The web app does not yet initialize the TypeScript Hosted LSP SDK, generate/restore a signer, open channels, or implement send/receive.
- The Hosted LSP registration endpoint now auto-creates the wallet account row from the SDK-generated public root key after the authenticated account submits its proof. Private keys are never accepted by the API.
- Supabase migrations 0005–0008, including the buyer identity and role-scoped phone fixes, are now applied to the production ALKEBU project and the Hosted LSP tenant columns have been verified.
- The local Fiber v0.11.0-rc1 process previously failed during CKB actor startup. The Hosted LSP must pass `lsp_get_status` before tenant registration can be tested.
- The web app still does not initialize the TypeScript Hosted LSP SDK, create/restore signers, open channels, or implement send/receive.
- The browser SDK is community-maintained, not an official Nervos SDK. Pin and test its version against Fiber v0.11.0-rc1 on testnet only.

## Blocking integration inputs

Before channel funding and payment can be enabled, configure and verify:
- Hosted LSP HTTP RPC URL and matching public node key (public configuration only).
- A trusted CKB chain data provider implementing transaction, cell, live-cell and median-time lookups.
- A CKB funding wallet adapter that requests explicit user approval and signs only its own inputs.
- A secure persistent browser storage/unlock and recovery experience.
- A verified testnet funding source and enough inbound/outbound liquidity.

Never expose the LSP operator Biscuit token or Fiber RPC directly to browsers. Never store a user's root secret or signing state in Supabase. Do not merge to `main`, deploy production, or switch to mainnet until two separate wallets pass the complete send/receive and recovery tests.
