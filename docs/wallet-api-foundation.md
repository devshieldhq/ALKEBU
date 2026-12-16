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
