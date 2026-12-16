# ALKEBU

**Commerce Without Borders.**

ALKEBU is a WhatsApp-first global commerce assistant. Buyers discover products, services, shops and rides through conversation. Merchants onboard and manage their offerings through WhatsApp.

Fiber Network is the only intended payment rail. Checkout must verify settlement with Fiber before an order is marked paid.

> Status: marketplace and WhatsApp conversation foundations exist, but a live WhatsApp service still needs Meta Cloud API configuration and a real message round-trip. Fiber wallet database and Hosted LSP registration API foundations are on the feature branch; browser signing, channel funding and two-wallet settlement are not yet verified. The website demo is not a live WhatsApp service.

## WhatsApp API setup

Configure WHATSAPP_API_VERSION, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN, WHATSAPP_WEBHOOK_VERIFY_TOKEN and WHATSAPP_APP_SECRET on the API service. Set the Meta callback to https://YOUR_API_HOST/api/v1/whatsapp/webhook and subscribe to messages. Keep all credentials private.

Apply database/migrations/0004_whatsapp_first_marketplace.sql before enabling the webhook.

The development simulator at POST /api/v1/whatsapp/dev/message does not contact Meta and is not proof of a live bot.

## Fiber wallet status

The non-custodial wallet work is isolated on feat/non-custodial-fiber-wallet and remains under review. Supabase stores wallet ownership and public metadata, not user private keys. Buyer and merchant wallet routes and the Hosted LSP registration proxy exist, but browser SDK signing, channel funding/liquidity, and a real payment between two independent wallets remain incomplete.

Read docs/operations/fiber-testnet-status.md before attempting setup. Do not deploy the feature branch or claim Fiber payments are live until the two-wallet test passes.

## Web demo

[Open the ALKEBU demo](https://alkebu-demo.onrender.com/demo) · [Visit the landing page](https://alkebu-demo.onrender.com)

## Repository layout

- apps/api: Fastify API, WhatsApp webhook and Fiber integration
- apps/web: Next.js public website and demo
- database: PostgreSQL schema and migrations
- docs: setup, operations and integration notes

Never commit real credentials or customer private keys.
