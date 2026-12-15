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
  draft_service_area TEXT,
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

ALTER TABLE whatsapp_contacts ADD COLUMN IF NOT EXISTS selected_listing_id UUID REFERENCES alkebu_listings(id);

CREATE TABLE IF NOT EXISTS alkebu_booking_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES alkebu_listings(id),
  buyer_phone TEXT NOT NULL REFERENCES whatsapp_contacts(phone_e164),
  merchant_phone TEXT NOT NULL REFERENCES whatsapp_contacts(phone_e164),
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED','ACCEPTED','DECLINED','CANCELLED','AWAITING_PAYMENT','PAID','COMPLETED')),
  amount_shannons BIGINT CHECK (amount_shannons IS NULL OR amount_shannons > 0),
  invoice_reference TEXT UNIQUE,
  payment_hash TEXT UNIQUE,
  invoice_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS alkebu_booking_requests_merchant_idx ON alkebu_booking_requests(merchant_phone, status, created_at DESC);

CREATE TABLE IF NOT EXISTS whatsapp_dev_outbox (
  id BIGSERIAL PRIMARY KEY,
  recipient_phone TEXT NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- These tables contain private phone numbers, location and transaction data.
-- The API accesses them through its trusted server-side PostgreSQL connection.
-- No direct anon/authenticated Data API access is granted by this migration.
ALTER TABLE whatsapp_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_inbound_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE alkebu_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alkebu_booking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_dev_outbox ENABLE ROW LEVEL SECURITY;
