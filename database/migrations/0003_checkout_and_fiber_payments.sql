ALTER TABLE orders ADD COLUMN idempotency_key TEXT, ADD COLUMN checkout_token_hash TEXT, ADD COLUMN checkout_expires_at TIMESTAMPTZ;
CREATE UNIQUE INDEX orders_store_idempotency_key_idx ON orders(store_id,idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX orders_checkout_token_hash_idx ON orders(checkout_token_hash) WHERE checkout_token_hash IS NOT NULL;
ALTER TABLE payments ADD COLUMN invoice_expires_at TIMESTAMPTZ;
CREATE INDEX orders_checkout_expiry_idx ON orders(checkout_expires_at) WHERE status='AWAITING_PAYMENT';
