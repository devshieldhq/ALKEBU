# Windows: run ALKEBU Hosted Fiber LSP on testnet

This guide uses the Fiber **v0.11.0-rc1** Windows binary and the testnet config shipped with that release. Hosted LSP in this release candidate is for devnet/testnet evaluation only, not mainnet.

## 1. Keep the two Fiber nodes separate

The existing v0.10.1 node and its data stay untouched. Use the v0.11.0-rc1 installation at:

\`C:\Users\<USER>\fiber-hosted-lsp-testnet\`

The shipped testnet configuration is:

\`config\testnet\config.yml\`

Use that file as the one working configuration. Back it up before editing it. Do not copy the v0.10.1 database into this directory. Because the v0.10.1 process is still running, the new node must use different P2P, HTTP RPC, and WebSocket ports. This guide assigns 8328, 8327, and 8329 respectively; keep the old node on its existing ports.

## 2. Generate the Biscuit key pair locally

From the ALKEBU repository root in **Command Prompt (CMD)**, run:

\`\`\`cmd
node scripts/fiber/generate-biscuit-keypair.mjs "%USERPROFILE%\fiber-hosted-lsp-testnet\biscuit-private.key"
\`\`\`

The helper writes the private key to the local file and prints the public key. Keep the private key outside Git, Supabase, browser storage, and chat. Restrict its Windows ACL using the \`icacls\` command printed by the helper.

Copy only the printed \`ed25519/...\` public key into \`rpc.biscuit_public_key\` in the Fiber config. Set \`rpc.biscuit_private_key_path\` to the absolute path of the local private-key file, for example:

\`\`\`yaml
biscuit_public_key: "ed25519/PASTE_THE_GENERATED_PUBLIC_KEY"
biscuit_private_key_path: "C:/Users/<USER>/fiber-hosted-lsp-testnet/biscuit-private.key"
\`\`\`

Never commit the private key or an operator token.

## 3. Enable Hosted LSP in the shipped testnet config

Back up and edit only the relevant settings in \`config\testnet\config.yml\`. Preserve the release's existing testnet bootnodes, chain scripts, and CKB settings. Change only the new node's listener ports to avoid colliding with the running v0.10.1 node.

Ensure these settings are present, merging them into existing sections rather than duplicating YAML keys:

\`\`\`yaml
fiber:
  listening_addr: "/ip4/0.0.0.0/tcp/8328"
  disable_built_in_watchtower: false

rpc:
  listening_addr: "127.0.0.1:8327"
  ws_listening_addr: "127.0.0.1:8329"
  biscuit_public_key: "ed25519/1d46d812b202de0da3c21a71e5ecc4ebbabcabbf6e2502a3350376b6f5fdb4c8"
  biscuit_private_key_path: "C:/Users/Marykimuyu/fiber-hosted-lsp-testnet/biscuit-private.key"
  enabled_modules:
    - channel
    - graph
    - payment
    - info
    - invoice
    - peer
    - watchtower
    - lsp
    - pubsub

lsp:
  token_ttl_secs: 2592000
  max_active_tenants: 64
  max_buffer_duration_ms: 604800000
  max_pending_deliveries: 1024
  max_pending_deliveries_per_tenant: 64

services:
  - fiber
  - rpc
  - ckb
  - lsp
\`\`\`

The shipped config already has an \`lsp\` section, but the service is commented out. Uncomment/add \`lsp\` under \`services\`, and make sure \`lsp\` is also in \`rpc.enabled_modules\`. Keep RPC and WebSocket bound to localhost. Do not expose ports 8327/8329 directly to the internet. Hosted LSP requires the built-in watchtower to remain enabled.

## 4. Create a server-only operator token

From the ALKEBU repository root in CMD, create a token with the \`write("lsp")\` permission:

\`\`\`cmd
npm run fiber:biscuit:token -- "%USERPROFILE%\fiber-hosted-lsp-testnet\biscuit-private.key" write "%USERPROFILE%\fiber-hosted-lsp-testnet\lsp-operator.token"
\`\`\`

The helper writes the token to a local file and does not print its contents. Keep it private. The API needs this token server-side for tenant registration; it must never be sent to the browser or stored in Supabase.

For read-only LSP status checks, create a separate \`read\` token rather than reusing the write token.

## 5. Start the new node

The directory passed to \`--dir\` must contain the active \`config.yml\`. For this installation, the shipped config directory can be used as the data directory because it contains \`config.yml\`:

\`\`\`cmd
"%USERPROFILE%\fiber-hosted-lsp-testnet\fnn.exe" --dir "%USERPROFILE%\fiber-hosted-lsp-testnet\config\testnet"
\`\`\`

Check \`fnn.exe --help\` if the installed binary's CLI differs. Start only one v0.11.0-rc1 process against this directory. This is separate from the existing v0.10.1 node data.

## 6. Verify before connecting ALKEBU

A successful process start is not proof that tenants, channels, liquidity, or payments are ready. Verify the LSP status RPC using a separate read-only Biscuit token and confirm that the response includes \`registered_tenants\` and \`active_tenants\`. A new service can correctly report zero tenants.

Do not connect the public Render API to this local RPC. Keep the first integration local until authenticated transport, tenant isolation, and authorization are implemented. Do not apply production Supabase migrations or deploy the wallet branch as part of this testnet setup.

## Current boundaries

- This is testnet evaluation of Fiber v0.11.0-rc1 only.
- The ALKEBU wallet API registration record is not a provisioned Fiber wallet.
- Tenant registration does not open or fund a channel.
- Real channel opening requires a user-controlled CKB funding wallet, independently trusted CKB chain data, explicit user approval, and sufficient testnet CKB.
- Never show an active wallet, balance, or settled payment until verified from Fiber state.

## References

- [Fiber: Run a Hosted LSP](https://www.fiber.world/docs/operate/hosted-lsp)
- [Fiber: Build a wallet with Hosted LSP](https://www.fiber.world/docs/build/sdk/hosted-lsp)
- [Fiber: TypeScript community SDK](https://www.fiber.world/docs/build/community-sdk/fiber-lsp-sdk)
