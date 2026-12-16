-- Allow the same verified phone to hold separate buyer and merchant wallet identities.
ALTER TABLE public.wallet_accounts
  DROP CONSTRAINT IF EXISTS wallet_accounts_owner_phone_e164_key;

CREATE UNIQUE INDEX IF NOT EXISTS wallet_accounts_owner_type_phone_unique
  ON public.wallet_accounts(owner_type, owner_phone_e164);
