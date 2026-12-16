# Fiber testnet setup and status

Last updated: 2026-12-16

This document records the local Windows Fiber work completed for ALKEBU. It intentionally excludes private keys, Biscuit secrets, tokens, wallet recovery material, and environment-variable values that could grant access.

## Repository scope

- Work branch: `feat/non-custodial-fiber-wallet`
- Wallet database foundation migration: `database/migrations/0005_non_custodial_fiber_wallet.sql`
- The migration is applied to the ALKEBU Supabase project and committed on this feature branch.
- Do not deploy this branch to the existing Render services or merge it into `main` until the Hosted LSP and wallet changes have been reviewed and tested.
- The marketplace simulator is out of scope and must remain unchanged.

## Existing local Fiber testnet node

- Windows directory: `C:\\Users\\Marykimuyu\\fiber-testnet`
- Binary: Fiber `v0.10.1` (`d9b6bbd`, 2026-11-14)
- P2P listen address: `/ip4/0.0.0.0/tcp/8228`
- JSON-RPC listen address: `127.0.0.1:8227` (localhost only)
- CKB testnet RPC configured as `https://testnet.ckbapp.dev/`
- Enabled services: `fiber`, `rpc`, `ckb`
- Node public key: `022fc0e9f81648fefb5935e16545999fc36600439c776f4a3fe42bd5ff8fdb1121`
- Last observed node status: running and connected to 5 peers.
- The node was tested through the local ALKEBU API using `FIBER_NODE_URL=http://127.0.0.1:8227` and `FIBER_NETWORK=testnet`.

The v0.10.1 node does not include Hosted LSP. Keep its data directory and configuration intact.

## Test invoice result

A real testnet invoice for 1,000 shannons was successfully generated and its invoice status checked. It was not paid. The invoice had a 15-minute expiry and should now be treated as expired. This is evidence of invoice creation only, not a successful payment or settlement.

The local node had no user channel available for the test. A node cannot prove the end-to-end ALKEBU payment flow by paying its own invoice; a separate payer wallet and sufficient channel liquidity are required.

## Separate Hosted LSP release candidate

- Windows directory: `C:\\Users\\Marykimuyu\\fiber-hosted-lsp-testnet`
- Binary: Fiber `v0.11.0-rc1` (`7a61b74`, 2026-11-28)
- Downloaded archive: `fiber-v0.11.0-rc1-windows.tar.gz`
- Archive SHA-256 was checked against the release checksum before extraction.
- Bundled testnet template: `config\\testnet\\config.yml`
- Template has an `lsp` section but the `lsp` service is commented out.
- Template currently enables `fiber`, `rpc`, and `ckb`; it does not yet enable Hosted LSP.
- Template RPC address is localhost `127.0.0.1:8227`. Use a distinct RPC port for the second node if the v0.10.1 process is still running.
- This release candidate is for testnet/devnet evaluation only, not mainnet.

Hosted LSP has NOT been configured or started. Before startup, configure a Biscuit Ed25519 public key and a protected private-key file, enable the LSP service and required RPC modules (`lsp`, `watchtower`, `pubsub`, plus the wallet's required channel/payment/invoice/info/peer/graph modules), and keep the built-in watchtower enabled. Keep RPC bound to localhost for local-only testing. Remote access requires a properly secured HTTPS/WSS deployment; never expose raw Fiber RPC publicly.

## Biscuit CLI build attempt

- Rustup installed using Windows Package Manager.
- Cargo is available (`cargo 1.100.1`).
- Attempted `cargo install biscuit-cli --vers 0.6.0-beta.2`.
- Compilation failed because the Microsoft MSVC linker `link.exe` is not installed.
- Biscuit CLI is not installed and no Biscuit keypair has been generated.
- Visual Studio Build Tools have not been installed.

Do not copy secrets into this repository or chat. Generate the operator keypair locally and restrict filesystem access to the private key.

## ALKEBU integration status

Existing API module: `apps/api/src/fiber.ts`

It currently supports:
- Connecting to one configured Fiber node using `FIBER_NODE_URL`.
- Testnet-only invoice creation.
- Invoice lookup/status checks.
- Node information checks.

It does NOT yet implement:
- Hosted LSP operator authentication or tenant registration.
- Per-user tenant tokens and isolated wallet RPC clients.
- Client-side root/channel key generation and signing.
- Durable encrypted wallet signer-state backup/recovery.
- Channel opening/funding, liquidity management or verified settlement callbacks.
- User-specific wallet balances and transaction history APIs.

The current local RPC URL `http://127.0.0.1:8227` is only reachable from the Windows machine running Fiber. It is not a valid Render API endpoint. Do not set it as the production Render `FIBER_NODE_URL`.

## Individual wallet model

ALKEBU's intended model is non-custodial:
- Each buyer and merchant receives a separate Fiber wallet identity/tenant.
- Wallet root keys and channel signing keys remain under the user's control on their device.
- ALKEBU stores public wallet/account mappings and transaction metadata only; never store user private keys or recovery secrets in Supabase.
- The Hosted LSP operates channel infrastructure and routes payments, but a tenant token does not replace the user's channel signatures.
- A tenant must open and fund a channel before it can use the channel for payments. Outbound payments require outbound liquidity on the user's side; inbound payments require liquidity on the LSP/trampoline side.
- A pending payment is not a completed payment. ALKEBU must verify settlement before marking an order paid.

No channel funding or on-chain spend has been authorized or performed as part of this setup.

## Official references

- Hosted LSP operator setup: https://www.fiber.world/docs/operate/hosted-lsp
- Hosted LSP concept and liquidity: https://www.fiber.world/docs/concept/liquidity/hosted-lsp
- Native wallet SDK guide: https://www.fiber.world/docs/build/sdk/hosted-lsp
- TypeScript community SDK status and Node.js requirements: https://www.fiber.world/docs/build/community-sdk/fiber-lsp-sdk

## Immediate next steps

1. Finish the local Biscuit CLI/keypair setup without changing the existing v0.10.1 node.
2. Configure and start v0.11.0-rc1 Hosted LSP in its separate data directory, on distinct P2P/RPC ports.
3. Authenticate locally and verify Hosted LSP status.
4. Register one test wallet tenant and confirm its token is tenant-scoped.
5. Implement client-side signing and durable wallet state before opening/funding a channel.
6. Test a payment between two separately registered test wallets and verify settlement.
7. Only then design secure hosted connectivity and deploy the ALKEBU integration.
