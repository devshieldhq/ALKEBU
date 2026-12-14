-- WhatsApp-number-based merchant authentication.
ALTER TABLE merchants ADD COLUMN IF NOT EXISTS phone_e164 TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS merchants_phone_e164_unique
  ON merchants (phone_e164) WHERE phone_e164 IS NOT NULL;

CREATE TABLE IF NOT EXISTS whatsapp_auth_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS whatsapp_auth_challenges_phone_created_idx
  ON whatsapp_auth_challenges (phone_e164, created_at DESC);
CREATE INDEX IF NOT EXISTS whatsapp_auth_challenges_expiry_idx
  ON whatsapp_auth_challenges (expires_at);
