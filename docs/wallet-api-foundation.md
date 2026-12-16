# ALKEBU wallet API foundation

This document describes the first authenticated wallet API slice. It is not a claim that Fiber Hosted LSP or end-to-end payments are operational.

## Current scope

- An authenticated merchant can register a client-generated compressed secp256k1 public key.
- The API associates that public identity with the merchant's verified WhatsApp phone and merchant account ID.
- A merchant can read their own wallet registration and paginated transaction history.
- The API never accepts or stores a private key, seed phrase, recovery phrase, or channel signer state.
- A new record remains `provisioning`. Registration does not create a Fiber LSP tenant, open a channel, add liquidity, or prove a payment.

## Endpoints

All endpoints require the existing merchant JWT in the Authorization bearer header.

### Register a public wallet identity

`POST /api/v1/wallets/register`

Request:

```json
{
  "walletPublicKey": "02... (33-byte compressed secp256k1 public key)",
  "walletAddress": "optional client-derived Fiber testnet address"
}
```

The operation is idempotent for the same merchant and public key. A different key cannot replace an existing registration; key rotation must be implemented as an explicit recovery flow.

### Read the authenticated merchant wallet

`GET /api/v1/wallets/me`

Returns only the wallet whose owner ID and verified phone match the merchant JWT.

### Read wallet transactions

`GET /api/v1/wallets/me/transactions?limit=25&before=<ISO timestamp>`

Returns at most 100 newest records for the authenticated merchant's wallet. Amounts are returned as decimal strings to avoid JavaScript integer precision loss.

## Explicitly not implemented yet

- Buyer wallet authentication and registration. The current HTTP OTP/JWT flow authenticates merchants only; WhatsApp buyer contacts are not equivalent to a browser-authenticated buyer session.
- Browser-side key generation, encrypted local key storage, recovery/export, or channel signer-state persistence.
- Fiber v0.11.0-rc1 Hosted LSP operator authentication and tenant registration.
- Tenant-scoped RPC clients, channel creation, CKB funding, liquidity management, payment sending, and settlement reconciliation.
- A wallet UI wired to these endpoints.

Do not expose Hosted LSP operator tokens or raw Fiber RPC to browsers. Do not mark an account active or a transaction settled until Fiber has independently verified the relevant state.


## Buyer and merchant account onboarding

The WhatsApp OTP request accepts an optional `role` field:

```json
{ "phone": "+254712345678", "role": "buyer" }
```

Omitting `role` preserves the existing merchant behavior. The role is stored on the OTP challenge and determines which account table is updated after the OTP is verified. A buyer JWT has `role: "buyer"`; a merchant JWT has `role: "merchant"`. Buyer and merchant identities are separate even when they use different phone numbers.

The buyer web entry point is `/buyer`. Merchant sign-in remains `/merchant`. Both redirect to their role-scoped wallet portal after verification.

## Role-scoped wallet endpoints

Merchant endpoints (merchant JWT):
- `POST /api/v1/wallets/register`
- `GET /api/v1/wallets/me`
- `GET /api/v1/wallets/me/transactions`

Buyer endpoints (buyer JWT):
- `POST /api/v1/buyer/wallets/register`
- `GET /api/v1/buyer/wallets/me`
- `GET /api/v1/buyer/wallets/me/transactions`

Both sets enforce owner ID, owner type, and verified phone matching. A buyer token cannot access merchant wallet records and vice versa.

## Database migration required

Apply `database/migrations/0006_buyer_wallet_identity.sql` after migration 0005. It adds the buyer account table and persists the requested account role on OTP challenges. The migration has been committed to this branch but has not been applied to the production Supabase project.

Also apply `database/migrations/0007_role_scoped_wallet_phone.sql`. It scopes wallet phone uniqueness by account role so the same verified number can have separate buyer and merchant wallets. This migration is also committed but has not been applied to production.

## Wallet UI status

- `/buyer/wallet` and `/merchant/wallet` are authenticated wallet portals.
- The portal reads only the signed-in account's wallet and transaction records.
- If no wallet exists, the portal shows the remaining provisioning steps. It does not generate a fake public key, display a fabricated balance, or claim a Fiber channel is active.
- A balance is intentionally shown as unavailable until it can be read and verified from the wallet's real channel state.
