# ALKEBU current implementation and Fiber testnet status

Last updated: 2026-12-16. This is the current handoff document and supersedes older Fiber progress notes.

## Repository state

- Repository: devshieldhq/ALKEBU
- Default branch: main
- Fiber work branch: feat/non-custodial-fiber-wallet
- Fiber pull request: #5, open against main
- Latest observed branch commit: eaec001a44606f2fad0f68e19faf4065698ca3bb
- Latest observed GitHub Actions CI run for that commit: passed.
- The Fiber branch is ahead of main and has not been merged. Keep the marketplace simulator and main branch unchanged.

## Implemented

### ALKEBU and WhatsApp foundation
- Buyer and merchant commerce flows, marketplace data model, and WhatsApp webhook/conversation foundation exist.
- A live WhatsApp bot is not confirmed operational. Meta Cloud API credentials, webhook reachability/subscription, and a real inbound/outbound message round-trip remain to be verified.
- The local development simulator does not contact Meta.
- The web demo is separate from a live WhatsApp service.

### Supabase
- Project alkebu-production is active.
- Marketplace and wallet schema migrations through 0008_hosted_lsp_tenant_binding.sql were applied and checked.
- Wallet tables store public wallet/account metadata and transaction records, not user private keys.
- RLS is enabled on buyers, wallet_accounts and wallet_transactions. No direct anon/authenticated wallet-table policies are configured; trusted server-side access is required.
- Supabase is the metadata/database layer. It does not run a persistent Fiber node.
- No Supabase Edge Functions are deployed.

### Fiber nodes
- Existing Fiber v0.10.1 node: C:\Users\Marykimuyu\fiber-testnet, local RPC 127.0.0.1:8227. It previously connected to peers and created a 1,000-shannon test invoice. That invoice was not paid. This version does not provide Hosted LSP.
- Separate Fiber v0.11.0-rc1 Hosted LSP installation: C:\Users\Marykimuyu\fiber-hosted-lsp-testnet, intended RPC 127.0.0.1:8327 and P2P port 8328.
- Hosted LSP startup previously failed during CKB actor startup with a missing-file error. The exact original missing file has not been conclusively identified.
- The repository startup script now prepares a separate CKB key file when missing, explicitly passes the CKB base directory to FNN, preserves the v0.10.1 data directory, and checks lsp_get_status before reporting readiness.
- The Hosted LSP process has NOT been verified running. Do not register tenants or fund channels until status succeeds.

### Fiber API and wallet integration
- Separate buyer and merchant wallet API routes exist.
- Hosted LSP tenant-registration proxy exists. It validates the client-signed registration proof and uses the server-only operator token; tenant metadata is stored against the authenticated account.
- The wallet portal can display stored public wallet and Hosted LSP metadata.
- The browser has NOT initialized the community fiber-lsp-sdk, created/restored a signer, persisted recovery state, opened channels, or implemented usable send/receive.
- Existing @ckb-ccc/fiber invoice helpers target the older single-node RPC path; they are not a complete multi-tenant Hosted LSP wallet.

## Not yet working or verified

1. Hosted LSP v0.11.0-rc1 startup and successful lsp_get_status.
2. Local Biscuit keypair and least-privilege operator token generation/validation on Windows.
3. Browser wallet SDK setup and safe per-account signer persistence/recovery.
4. Buyer and merchant tenant registration through a running Hosted LSP.
5. CKB funding, channel opening/readiness, and inbound/outbound liquidity.
6. Invoice creation and payment through separate wallets.
7. Independent receiver-side settlement verification and ALKEBU order update.
8. Live WhatsApp Cloud API inbound/outbound message round-trip.

No real buyer-to-seller Fiber settlement has been demonstrated. Do not show fabricated balances, payment success, wallet addresses or transaction history.

## Safety and deployment boundaries

- Testnet only. Hosted LSP v0.11.0-rc1 is for testnet/devnet evaluation, not mainnet funds.
- Never commit, paste or upload private keys, Biscuit secrets, operator/tenant tokens, seed phrases or recovery backups.
- Never expose raw Fiber RPC publicly.
- Never store user signing keys in Supabase.
- Do not merge or deploy the Fiber feature branch until a buyer and separate seller wallet complete a real payment and both sides verify settlement.
- No paid hosting or cloud upgrade is authorized. Continue diagnostics on the existing local node until a suitable free option is explicitly chosen.

## Next work session

### Browser-based route first
Try the connected browser or browser-based development environment to inspect whether it can access the local Hosted LSP folder and start FNN. Do not claim it can control local processes unless access is actually available. If it cannot, avoid CMD/PowerShell and agree on another UI-based route.

### WhatsApp API route
If browser-based local Fiber startup is not possible, pause node setup and verify the WhatsApp API foundation:
1. Inspect webhook verification and message handler code.
2. Check required environment variable names without exposing their values.
3. Verify Meta app, phone number, webhook subscription and callback reachability through the browser where possible.
4. Test inbound and outbound messages with a real WhatsApp test number.
5. Keep payment checkout disabled until Fiber settlement is real.

WhatsApp messaging can be tested independently; it must not pretend Fiber payments are enabled.
