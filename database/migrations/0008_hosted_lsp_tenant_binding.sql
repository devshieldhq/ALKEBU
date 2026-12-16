-- Bind a wallet to one Hosted LSP tenant without storing the tenant access token.
-- Tenant credentials and all signing/recovery secrets remain in the user's browser storage.
ALTER TABLE public.wallet_accounts
  ADD COLUMN IF NOT EXISTS lsp_tenant_id TEXT,
  ADD COLUMN IF NOT EXISTS lsp_invoice_pubkey TEXT,
  ADD COLUMN IF NOT EXISTS lsp_expires_at_ms BIGINT,
  ADD COLUMN IF NOT EXISTS lsp_registered_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS wallet_accounts_lsp_tenant_id_unique
  ON public.wallet_accounts(lsp_tenant_id)
  WHERE lsp_tenant_id IS NOT NULL;
