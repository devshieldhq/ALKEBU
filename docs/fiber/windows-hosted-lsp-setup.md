# Start ALKEBU Hosted Fiber LSP on Windows

This helper targets the isolated Fiber v0.11.0-rc1 testnet installation at
`%USERPROFILE%\fiber-hosted-lsp-testnet`. It does not modify or stop the
existing Fiber v0.10.1 node.

From the ALKEBU repository root, run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\fiber\start-hosted-lsp-testnet.ps1
```

The script checks that the executable, Biscuit private key, operator write
token, and config template exist; checks that ports 8327, 8328, and 8329 are
free; backs up the current config; installs the Hosted LSP testnet config;
creates a read-only status token if needed; securely prompts for the CKB
wallet encryption password; starts the v0.11 node; and calls
`lsp_get_status` over localhost.

Choose a strong password of at least 12 characters and keep it safe. Fiber
uses it to encrypt its local CKB wallet key. The script does not save the
password in the repository or print it.

The operator write token and private key stay on the machine. Do not paste
either token or the private key into chat, GitHub, or a client-side app.

A successful status response only proves the LSP RPC is running. It does not
prove a tenant is registered, a channel is open/funded, or a payment has
settled. Those require a wallet registration proof, a CKB funding wallet,
channel setup, and a second payer/wallet for an end-to-end test. Hosted LSP
v0.11.0-rc1 is for testnet/devnet evaluation only, not mainnet.

Logs are written to `hosted-lsp.stdout.log` and `hosted-lsp.stderr.log`
inside the Fiber installation folder.
