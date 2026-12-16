# ALKEBU wallet foundation

This is an implementation-status document. The wallet API and portals are scaffolding; they do not yet provision a usable Fiber wallet or execute payments.

## Implemented on `feat/non-custodial-fiber-wallet`

- Buyer and merchant OTP flows issue role-scoped JWTs.
- Buyer and merchant wallet endpoints are separated and enforce account ID, role, and verified phone ownership.
- Wallet registration accepts a compressed secp256k1 public key only. The API never accepts or stores a private key, seed phrase, recovery phrase, or channel signer state.
- Registration is idempotent for the same public key and creates a `provisioning` record.
- Buyer and merchant wallet portals show registration and transaction history, with balance unavailable until independently verified from Fiber channel state.
- Migrations `0006_buyer_wallet_identity.sql`, `0007_role_scoped_wallet_phone.sql`, and `0008_hosted_lsp_tenant_binding.sql` are committed but have not been applied to production Supabase.
- The Hosted LSP registration endpoint accepts the TypeScript SDK's hexadecimal `signed_at` field, binds the returned tenant ID and invoice public key to the authenticated wallet, and returns the SDK's expected registration result shape. It never stores the tenant access token.

## Endpoints

Merchant JWT:
- `POST /api/v1/wallets/register`
- `GET /api/v1/wallets/me`
- `GET /api/v1/wallets/me/transactions`

Buyer JWT:
- `POST /api/v1/buyer/wallets/register`
- `GET /api/v1/buyer/wallets/me`
- `GET /api/v1/buyer/wallets/me/transactions`

The registration request contains a 33-byte compressed public key and an optional client-derived address. A different key cannot replace an existing registration; key recovery and rotation need a dedicated flow.

## Not implemented yet

- Local root-key creation, encrypted backup/recovery, and durable channel signer storage.
- Browser-side SDK integration, unlock/backup UX, and tenant-token refresh lifecycle.
- Channel opening with external funding, independent CKB transaction verification, and watchtower-backed signing.
- Verified channel balances, invoice creation, outbound payment, inbound settlement, and reconciliation.
- Live WhatsApp delivery and production wallet provisioning.

## Security boundaries

- Root keys, channel signing keys, recovery material, and signer state must remain under the user's control on their device. Never send them to ALKEBU API or Supabase.
- The LSP operator Biscuit credential stays server-side. A user's tenant token is distinct and must be stored in the user's local signer session.
- Never expose raw Fiber RPC or operator credentials to a browser or public internet endpoint.
- Do not mark a wallet active, display a balance, or mark a transaction settled until the relevant Fiber state is independently verified.
- Do not enable Hosted LSP or public sandbox RPC on Render until transport authentication, tenant isolation, and authorization are implemented.

## Next implementation milestone

1. Configure the already-downloaded Fiber `v0.11.0-rc1` Windows binary using its shipped `config/testnet/config.yml`. Back up that config, enable `lsp`, keep the built-in watchtower enabled, configure Biscuit keys, and keep RPC/WebSocket on localhost. Follow [the Windows Hosted LSP runbook](./windows-hosted-lsp.md). Do not upgrade or reuse the existing v0.10.1 node database.
2. Generate a Biscuit keypair and a server-only `write("lsp")` operator token using the repository's Node helper scripts. Keep both private files outside Git and Supabase.
3. Verify the local LSP status endpoint with a separate read-only `read("lsp")` token. Do not connect the public Render API to this local RPC.
4. Integrate and security-review the independently maintained TypeScript `fiber-lsp-sdk@0.1.1` browser client against Fiber `v0.11.0-rc1` (testnet only). It wraps Fiber's Rust signer in WASM and uses encrypted IndexedDB storage. It is not an official Fiber/Nervos SDK, so pin the exact version and test recovery before enabling real funds.
5. Supply the SDK with trusted LSP network configuration, an independent CKB chain provider, a real user-controlled CKB funding wallet, and explicit approval for wallet-funded transactions. A testnet CKB wallet with sufficient faucet-funded CKB is required before opening channels.

The browser wallet runtime must:
1. Generate or import the root key locally and offer an explicit secure backup flow.
2. Persist SDK signer records atomically; never restore stale signer snapshots or reuse MuSig2 nonces.
3. Generate a fresh registration proof locally and send only the proof to the ALKEBU hosting API.
4. Receive the tenant token from the hosting API and save it only in the local signer session.
5. Open channels through the SDK external-funding flow, verify the proposed funding transaction independently, and require user approval before signing or broadcasting.
6. Subscribe to channel/watchtower signing requests, validate them through `HostedSession`, and submit only SDK-approved signatures.
7. Verify channel state and payment settlement before updating the UI or transaction ledger.

No real wallet is provisioned by the current API registration endpoint.
