# Fiber testnet setup and implementation status

Last verified: 2026-12-16

## Goal

ALKEBU uses Fiber Network as its sole payment rail. The product direction is a non-custodial wallet: wallet root/channel signing keys stay with the user; ALKEBU's API stores public wallet metadata and verified payment records only.

## Windows testnet environment

The following setup was performed on the developer's Windows machine:

- Existing Fiber node: `C:\\Users\\Marykimuyu\\fiber-testnet`
- Existing node binary: Fiber `v0.10.1` (`d9b6bbd`)
- Existing node RPC: `http://127.0.0.1:8227` (localhost only)
- Existing node P2P listener: `/ip4/0.0.0.0/tcp/8228`
- Existing CKB endpoint: `https://testnet.ckbapp.dev/`
- Existing node was started and queried successfully; reported 5 peers at the time of the check.
- A test invoice for 1,000 shannons was created successfully. It was not paid; no successful Fiber settlement has been demonstrated.
- The original v0.10.1 node and its data directory must remain intact.

A separate release candidate was downloaded and its SHA-256 checked before extraction:

- Separate folder: `C:\\Users\\Marykimuyu\\fiber-hosted-lsp-testnet`
- Binary: Fiber `v0.11.0-rc1` (`7a61b74`)
- Bundled testnet template: `config/testnet/config.yml`
- The template includes an `lsp` configuration section, but the `lsp` service is commented out by default.
- The v0.11.0-rc1 node has not been started or funded.

**Release boundary:** Hosted LSP first appears in v0.11.0-rc1 and this release candidate is for devnet/testnet evaluation only. Do not use it for mainnet funds.

## Hosted LSP configuration requirements

The official Fiber Hosted LSP guide specifies:

- Enable services `fiber`, `ckb`, `rpc`, and `lsp`.
- Keep the built-in watchtower enabled (`fiber.disable_built_in_watchtower: false`).
- Configure `rpc.biscuit_public_key` and `rpc.biscuit_private_key_path`.
- If explicitly setting `rpc.enabled_modules`, include the modules the wallet needs, including `channel`, `graph`, `payment`, `info`, `invoice`, `peer`, `watchtower`, `lsp`, and `pubsub`.
- Keep HTTP RPC bound to localhost unless a separately secured HTTPS reverse proxy is deliberately deployed. Use WSS for remote signing subscriptions.
- Keep the Biscuit private key, operator token, tenant token, and node data out of Git. Restrict local key/token files to the Fiber operator account.
- Issue separate least-privilege operator tokens: `write("lsp")` for registration/admin operations and `read("lsp")` for status queries. Never ship an operator token to the browser.

The testnet template already has conservative tenant and pending-delivery limits. Review the full current official guide before changing them.

## Biscuit tooling: Windows path without MSVC

Rustup and Cargo were installed, but `cargo install biscuit-cli --vers 0.6.0-beta.2` failed because the Microsoft MSVC linker `link.exe` was missing. Visual Studio Build Tools installation was proposed but not completed.

To avoid that large installation, this branch now includes local helper scripts using Node's built-in Ed25519 key generation and Eclipse Biscuit's official WASM implementation:

1. From the ALKEBU repository root, run `npm install` to install the pinned `@biscuit-auth/biscuit-wasm@0.6.0` dev dependency.
2. Generate a Biscuit keypair directly into the separate Hosted LSP folder:
   `node scripts/fiber/generate-biscuit-keypair.mjs C:\\Users\\Marykimuyu\\fiber-hosted-lsp-testnet\\biscuit-private.key`
3. The script prints only the public key. Put that value in `rpc.biscuit_public_key`; set `rpc.biscuit_private_key_path` to the local private-key file path.
4. Restrict the private key file ACL using the exact `icacls` command printed by the script.
5. Create least-privilege operator tokens locally:
   `node --experimental-wasm-modules scripts/fiber/create-lsp-operator-token.mjs C:\\Users\\Marykimuyu\\fiber-hosted-lsp-testnet\\biscuit-private.key read C:\\Users\\Marykimuyu\\fiber-hosted-lsp-testnet\\lsp-read.token`
   Repeat with `write` and a different output file for admin operations.
6. Keep both token files local and restrict their ACLs. Never paste or commit them.

The helper scripts have been added but have **not yet been executed on the developer's machine**. Verify the generated keypair and token against the v0.11.0-rc1 node before starting the service. Do not assume Hosted LSP authentication is ready until the node accepts the key and the status RPC succeeds.

## ALKEBU integration status

- API Fiber adapter: `apps/api/src/fiber.ts`; uses `@ckb-ccc/fiber`, requires `FIBER_NETWORK=testnet` and `FIBER_NODE_URL`, and currently implements node info, invoice creation and invoice lookup against a single Fiber node.
- Existing API sandbox routes are gated by `FIBER_SANDBOX_ENABLED=true`. They are not a production wallet or multi-tenant Hosted LSP integration.
- A local API test previously connected to the v0.10.1 node through `http://127.0.0.1:8227`, and node status/invoice creation worked.
- A local URL is not reachable from Render. Do not set Render's `FIBER_NODE_URL` to localhost and expect it to work.
- Render's API environment currently has `FIBER_NETWORK` but no `FIBER_NODE_URL` or `FIBER_SANDBOX_ENABLED`. Keep public sandbox routes disabled until they have authentication, per-wallet authorization, and abuse protection.
- Do not expose Fiber JSON-RPC directly to the public internet.

## Wallet database foundation

Migration `database/migrations/0005_non_custodial_fiber_wallet.sql` was applied to the ALKEBU Supabase project and committed on the feature branch. It creates:

- `wallet_accounts`: buyer/merchant owner metadata, public wallet key, network and provisioning status.
- `wallet_transactions`: direction, amount in shannons, payment hash, Fiber transaction reference and settlement status.

Both tables have RLS enabled, no client policies, and direct `anon`/`authenticated` privileges revoked. The trusted API service role is intended to access them. The migration does not store private keys.

This is a schema foundation only. It does not yet provision user wallets, register Hosted LSP tenants, open channels, persist client signer recovery state, or perform payments.

## Required end-to-end milestones

1. Generate and validate the local Biscuit keys and operator tokens, configure a fresh v0.11.0-rc1 data directory, and start Hosted LSP with localhost-only RPC, watchtower and LSP services.
2. Verify LSP status using a local read-only operator token.
3. Implement tenant registration using a client-signed proof and server-side operator authorization. Persist only public wallet metadata and tenant access material as appropriate; never store user signing keys.
4. Select and audit a compatible client signer SDK. The official Fiber guide documents the Rust `fiber-lsp-sdk`; the independent TypeScript SDK currently documents Node.js 24+, while this repository uses Node.js 22. Do not install it blindly or silently upgrade the runtime.
5. Implement durable client-side signer/session recovery and independent CKB chain verification.
6. Define and test channel funding and liquidity onboarding. Opening a channel requires on-chain funding; outbound and inbound liquidity are directional. Do not claim deposits or incoming payments work until channel state and liquidity are verified.
7. Implement authenticated ALKEBU API routes for invoice creation, payment initiation, pending delivery, settlement verification, transaction history and idempotent order updates.
8. Run a two-wallet test: one wallet creates an invoice; a separate funded wallet pays it; both sides independently verify settlement. A self-payment from one node is not a valid end-to-end test.
9. Deploy only after the Hosted LSP endpoint is securely reachable over HTTPS/WSS and credentials are stored as server secrets. Keep the current simulator unchanged.

## Safety and status rules

- Testnet only. No mainnet funds.
- No private keys, Biscuit private keys, tokens, seed phrases, or wallet backups in Git, logs, chat, or Supabase.
- Never mark an order paid from a screenshot, client callback, invoice creation response, or pending status.
- Only a verified Fiber settlement for the expected invoice, amount and asset may mark an order paid.
- Never claim payment success until a separate payer completes the payment and the receiver verifies settlement.
