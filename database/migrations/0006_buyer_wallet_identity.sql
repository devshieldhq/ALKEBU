-- Buyer identity and account-role selection for WhatsApp OTP authentication.
ALTER TABLE public.whatsapp_auth_challenges
  ADD COLUMN IF NOT EXISTS account_role TEXT NOT NULL DEFAULT 'merchant'
  CHECK (account_role IN ('buyer', 'merchant'));

CREATE TABLE IF NOT EXISTS public.buyers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  phone_e164 TEXT NOT NULL UNIQUE CHECK (phone_e164 ~ '^\\+[1-9][0-9]{7,14}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS buyers_phone_e164_idx ON public.buyers(phone_e164);
