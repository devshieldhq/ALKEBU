-- Non-custodial Fiber wallet foundation.
-- Private keys and recovery secrets MUST remain client-side and must never be stored here.
CREATE TABLE IF NOT EXISTS public.wallet_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type TEXT NOT NULL CHECK (owner_type IN ('buyer','merchant')),
  owner_id UUID NOT NULL,
  owner_phone_e164 TEXT NOT NULL UNIQUE CHECK (owner_phone_e164 ~ '^\\+[1-9][0-9]{7,14}$'),
  network TEXT NOT NULL DEFAULT 'testnet' CHECK (network IN ('testnet','mainnet')),
  wallet_public_key TEXT NOT NULL UNIQUE CHECK (wallet_public_key ~ '^0[23][0-9a-fA-F]{64}$'),
  fiber_node_pubkey TEXT,
  wallet_address TEXT,
  key_scheme TEXT NOT NULL DEFAULT 'secp256k1-local' CHECK (key_scheme IN ('secp256k1-local')),
  status TEXT NOT NULL DEFAULT 'provisioning' CHECK (status IN ('provisioning','active','suspended','recovery_required')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(owner_type, owner_id)
);

CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallet_accounts(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('inbound','outbound')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed','expired')),
  amount_shannons BIGINT NOT NULL CHECK (amount_shannons > 0),
  asset_id TEXT NOT NULL DEFAULT 'Fibt',
  payment_hash TEXT UNIQUE,
  fiber_transaction_id TEXT UNIQUE,
  counterparty_public_key TEXT,
  description TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS wallet_transactions_wallet_created_idx
  ON public.wallet_transactions(wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS wallet_transactions_status_idx
  ON public.wallet_transactions(status);

-- No client-side direct access. The trusted API uses its server-side database role.
ALTER TABLE public.wallet_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wallet_accounts, public.wallet_transactions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wallet_accounts, public.wallet_transactions TO service_role;
