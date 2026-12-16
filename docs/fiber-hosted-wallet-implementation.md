# ALKEBU Hosted Fiber Wallet Integration

Status: implementation specification; no Hosted LSP tenant or channel is provisioned yet.

## Compatibility boundary

- ALKEBU's existing local Fiber node is v0.10.1. Keep its data directory and process untouched.
- Hosted LSP first appears in Fiber v0.11.0-rc1. Use a separate testnet node, fresh data directory, and separate RPC/P2P/WebSocket ports.
- Pin the node and all Rust SDK crates to the same `v0.11.0-rc1` revision. This release candidate is for devnet/testnet evaluation, not mainnet.
- Do not use the independently maintained TypeScript `fiber-lsp-sdk@0.1.1` in the current Node 22 app: its published Node runtime requirement is Node 24+.

## Trust boundaries

| Component | Holds | Must never hold |
|---|---|---|
| Buyer/merchant wallet client | Root secret, channel signer state, tenant token, invoice preimages, local approvals | LSP operator Biscuit private key |
| ALKEBU API registration service | Operator Biscuit token with `write("lsp")`; authenticated account-to-wallet association | Root secret, channel signing keys, preimages |
| Hosted LSP | Tenant protocol state, private channels, routing and delivery state | User root secret or user channel signing secrets |
| CKB funding wallet | Its own CKB spending keys | Fiber root/channel signing secrets |

The Supabase wallet record stores only public identity and non-secret status metadata. Never put a root secret, channel signer store, recovery backup, preimage, or tenant token in Supabase.

## Official SDK contract

Use the native Rust SDK from the Fiber repository:

```toml
[dependencies]
fiber-lsp-sdk = { git = "https://github.com/nervosnetwork/fiber.git", tag = "v0.11.0-rc1" }
fiber-types = { git = "https://github.com/nervosnetwork/fiber.git", tag = "v0.11.0-rc1" }
fiber-json-types = { git = "https://github.com/nervosnetwork/fiber.git", tag = "v0.11.0-rc1" }
```

The SDK supports native and `wasm32-unknown-unknown` targets. A web wallet therefore needs a reviewed WASM/native binding plus durable browser storage; the SDK itself does not provide browser transport, background tasks, secure storage, or UI approval.

## Required client implementation

1. Implement a durable `SignerStore`. Its compare-and-swap operation must be atomic. IndexedDB is the browser target; a native target must use a transactional durable store. Do not use `MemoryStore` outside tests.
2. Generate a root identity with `RootSigner::create_random(store)`. Persist the root backup in an explicit user-controlled secure backup flow. Do not silently write the raw 32-byte backup to localStorage, sessionStorage, logs, or an ordinary application database.
3. Create `HostedSession::new(root_signer).with_policy(SigningPolicy::Manual)`. Persist `HostedSessionState` and all unfinished operations durably.
4. Pin and independently verify the LSP node public key from trusted deployment configuration. Generate a cryptographically random 32-byte request ID and use the wallet clock in milliseconds.
5. Call `begin_registration(trusted_lsp_node_id, request_id, signed_at)` locally. Send only the signed registration proof to ALKEBU's authenticated registration endpoint.
6. The ALKEBU registration service calls Fiber `lsp_register_tenant` using its server-only operator token. It returns the registration result to the same authenticated wallet owner. The client validates the tenant identity with `finish_registration(result)`, then persists `session.state()`. A lost response requires a fresh proof and request ID.
7. Use the returned tenant token for tenant-scoped Fiber RPC and WebSocket calls. Never return the operator token to the client.
8. Implement and test the full channel signing loop. Each request must be validated by the SDK and matched to a locally approved operation. Persist state before submitting a signature. Start with manual approval; do not auto-approve unverified LSP requests.
9. Before channel funding, implement `OpeningNetwork`, `TenantOpeningRpc`, `FundingVerifier`, and `OpeningPersistence`. Independently verify CKB live cells, contracts, asset, contributions, net debit, change, and fees.
10. Do not release CKB funding signatures until the initial commitment exchange is complete and the SDK confirms a recoverable local commitment. Only mark a channel usable after Fiber reports `ChannelReady` and independent CKB confirmation.
11. Implement invoice and payment authorization, settlement verification, recovery and restart tests before enabling checkout. A successful RPC response or a pending/received invoice is not proof of settlement.

## Hosted LSP operator setup

The separate v0.11.0-rc1 testnet node requires the `fiber`, `ckb`, `rpc`, and `lsp` services, Biscuit keypair configuration, the `lsp` and `pubsub` RPC modules, a WebSocket endpoint, and the built-in watchtower enabled. Keep HTTP and WebSocket RPC bound to loopback unless a separately secured HTTPS/WSS gateway with authentication is deployed.

The operator token with `write("lsp")` belongs only to the operator process. The existing helper scripts generate Biscuit material locally; private key and token files must stay outside Git and have restrictive Windows ACLs. Never expose raw Fiber RPC publicly.

## Release gates

- [ ] v0.11.0-rc1 Hosted LSP node runs from a fresh testnet data directory without modifying the existing v0.10.1 node.
- [ ] Operator Biscuit keypair and token are generated locally and excluded from Git.
- [ ] Two distinct test tenants register and restore after process restart.
- [ ] SignerStore atomicity, persistence, and crash recovery tests pass.
- [ ] Each tenant opens a separately funded private channel with independently verified CKB funding.
- [ ] Two-tenant test payment settles and both wallets independently verify matching commitment histories and balances.
- [ ] Interrupted inbound payment, reconnect, expiry, and recovery tests pass.
- [ ] Only then connect the verified wallet flow to ALKEBU checkout and expose a real payment option.

Until these gates pass, wallet status remains `provisioning`, balance remains unverified, and ALKEBU must not claim a real Fiber payment is available.
