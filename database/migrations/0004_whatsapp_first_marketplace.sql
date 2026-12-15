-- WhatsApp-first ALKEBU marketplace foundation.
CREATE TABLE IF NOT EXISTS whatsapp_contacts (
  phone_e164 TEXT PRIMARY KEY,
  role TEXT CHECK (role IN ('merchant','buyer')),
  state TEXT NOT NULL DEFAULT 'choose_role',
  display_name TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_label TEXT,
  pending_image_media_id TEXT,
  draft_listing_kind TEXT CHECK (draft_listing_kind IN ('product','service','ride')),
  draft_listing_title TEXT,
  draft_listing_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS whatsapp_contacts_location_idx ON whatsapp_contacts(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE TABLE IF NOT EXISTS whatsapp_inbound_messages (
  message_id TEXT PRIMARY KEY,
  sender_phone TEXT NOT NULL,
  message_type TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alkebu_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_phone TEXT NOT NULL REFERENCES whatsapp_contacts(phone_e164) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('product','service','ride')),
  title TEXT NOT NULL,
  description TEXT,
  price_display TEXT,
  currency TEXT NOT NULL DEFAULT 'CKB' CHECK (currency = 'CKB'),
  price_shannons BIGINT CHECK (price_shannons IS NULL OR price_shannons > 0),
  image_media_id TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_label TEXT,
  service_area TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS alkebu_listings_active_kind_idx ON alkebu_listings(kind, created_at DESC) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS alkebu_listings_search_idx ON alkebu_listings USING GIN (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,'')));

CREATE TABLE IF NOT EXISTS whatsapp_dev_outbox (id BIGSERIAL PRIMARY KEY, recipient_phone TEXT NOT NULL, message_text TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
