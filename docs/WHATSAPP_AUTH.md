# WhatsApp merchant authentication

ALKEBU uses a merchant's verified WhatsApp number as their account identity. Registration and login share one flow: a verified number creates a merchant on first use and signs in the existing merchant on later use.

## Flow

1. The web app sends an E.164 phone number to `POST /api/v1/auth/whatsapp/request`.
2. The API creates a random six-digit, five-minute challenge and sends it through the WhatsApp Cloud API using an approved message template.
3. The merchant submits the challenge ID and code to `POST /api/v1/auth/whatsapp/verify`.
4. The API verifies and consumes the challenge once, creates or finds the merchant, and returns a 15-minute bearer token.
5. The web app stores the short-lived token in session storage and uses it for protected merchant endpoints.

## Required environment

API:
- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: random secret, at least 32 bytes.
- `AUTH_OTP_SECRET`: a separate random secret, at least 32 bytes.
- `WEB_ORIGIN`: exact deployed web origin.
- `WHATSAPP_API_VERSION`: configured Meta Graph API version, e.g. the version enabled for your Meta app.
- `WHATSAPP_PHONE_NUMBER_ID`: WhatsApp Cloud API sender phone-number ID.
- `WHATSAPP_ACCESS_TOKEN`: server-side token with permission to send messages.
- `WHATSAPP_OTP_TEMPLATE_NAME`: approved template name (default `alkebu_login_otp`).
- `WHATSAPP_OTP_TEMPLATE_LANGUAGE`: approved template language code (default `en`).

Web:
- `NEXT_PUBLIC_API_URL`: public base URL of the deployed ALKEBU API.

Create and approve the WhatsApp message template in Meta before testing. Its body must accept one text parameter containing the six-digit code. Meta may require an authentication-category OTP template and matching button configuration; configure the template exactly as approved in WhatsApp Manager.

Generate independent secrets locally, for example with Node:
```sh
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```
Run it twice and use one output for each secret. Never commit real credentials.

## Database

For an existing ALKEBU database, apply `database/migrations/0002_whatsapp_merchant_auth.sql` once. For a fresh database, use `database/schema.sql`.

## Endpoints

- `POST /api/v1/auth/whatsapp/request` — body: `{ "phone": "+14155552671" }`
- `POST /api/v1/auth/whatsapp/verify` — body: `{ "challengeId": "...", "code": "123456", "displayName": "Optional name" }`
- `GET /api/v1/auth/me` — bearer token required.
- `POST /api/v1/stores` — bearer token required; creates a store owned by the authenticated merchant.

Phone numbers must use E.164 format. Challenges expire after five minutes, allow at most five verification attempts, and are single-use. The API limits code requests to three per phone number per fifteen minutes. The API also applies an IP-based request limit.

## Security notes

- OTP values are never returned by the API or written to logs. Only an HMAC digest is stored.
- Keep WhatsApp and signing secrets server-side.
- The bearer token is short-lived. The current MVP asks merchants to verify again after expiry; refresh-token rotation is a later hardening step.
- The web MVP stores the short-lived token in session storage. Before broad production rollout, consider moving to same-site, HTTP-only cookies with CSRF protection if the web and API deployment topology supports it.
- Do not expose store write routes without the authentication pre-handler and merchant ownership checks.
