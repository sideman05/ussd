# ShehenaNet API

Production-ready Node.js/Express backend for ShehenaNet, a USSD/SMS-powered logistics platform connecting cargo owners with informal transporters such as boda, bajaji, pickup and truck drivers.

## Features

- JWT admin/operator authentication with bcrypt password hashing
- Prisma ORM with PostgreSQL production schema
- Driver, cargo, offer, event, SMS log, USSD session and revenue models
- Africa's Talking SMS and USSD webhook support
- Simulated SMS mode for local development
- Race-safe cargo assignment using database transactions
- Idempotent incoming SMS handling using provider message IDs and lifecycle checks
- Offer expiry and automatic driver release
- Request validation with Zod
- Helmet, CORS, rate limiting and structured error handling
- Morgan/Winston logging
- Swagger docs at `/api/docs`
- Seed data and unit tests

## Setup

```bash
cd shehenanet-api
npm install
cp .env.example .env
```

Edit `.env` and set `DATABASE_URL` plus a strong `JWT_SECRET`.

If you do not have PostgreSQL credentials ready, use the local SQLite demo setup instead:

```bash
cp .env.local.example .env
npm run local:setup
npm run dev
```

This uses `prisma/schema.sqlite.prisma` and `DATABASE_URL="file:./dev.db"`. PostgreSQL remains the default production schema.

## Environment Variables

```text
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/shehenanet?schema=public
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d
AT_USERNAME=
AT_API_KEY=
AT_SENDER_ID=
AT_ENABLE_REAL_SMS=false
SMS_SIMULATION_MODE=true
OFFER_EXPIRY_MINUTES=2
PLATFORM_COMMISSION_RATE=0.10
CORS_ORIGIN=http://localhost:5173
```

Use PostgreSQL in production. SQLite can be used only for local experimentation with a separate Prisma schema, but this production schema is configured for PostgreSQL.

## Prisma

Production PostgreSQL:

```bash
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run seed
```

Local SQLite development:

```bash
npm run local:setup
```

Seed login:

```text
admin@shehenanet.test / Password123!
```

## Run Locally

```bash
npm run dev
```

Health check:

```bash
curl http://localhost:5000/health
```

Swagger docs:

```text
http://localhost:5000/api/docs
```

USSD testing guide:

```text
USSD_TESTING_GUIDE.md
```

SMS callback guide:

```text
SMS_CALLBACK_GUIDE.md
```

## Auth Flow

First user registration creates an admin. After the first user exists, only an authenticated admin can register more dashboard users.

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@shehenanet.test","password":"Password123!"}'
```

Use the returned token:

```bash
Authorization: Bearer YOUR_TOKEN
```

## Create Cargo

```bash
curl -X POST http://localhost:5000/api/cargo \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "pickupArea":"Kariakoo",
    "dropoffArea":"Sinza",
    "weightKg":120,
    "requiredVehicle":"PICKUP",
    "price":12000,
    "customerPhone":"+255700000099",
    "description":"Katoni 5 za bidhaa"
  }'
```

The API creates the cargo, calculates commission, ranks drivers, creates top-3 offers, sets drivers to `OFFERED_JOB`, sends SMS offers or simulated SMS, and returns selected drivers and offers.

## Test SMS Commands With Curl

Use the cargo code returned by `POST /api/cargo` and a phone number from a driver who received an offer.

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/json" \
  -d '{"id":"sms-1","from":"+255712345678","text":"YES SN202"}'
```

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/json" \
  -d '{"id":"sms-2","from":"+255712345678","text":"PICKED SN202"}'
```

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/json" \
  -d '{"id":"sms-3","from":"+255712345678","text":"DELIVER SN202 8392"}'
```

Other supported SMS commands:

```text
YES SN204
NO SN204
PICKED SN204
DELIVER SN204 8392
AVAILABLE KARIAKOO
OFFLINE
HELP
```

## Africa's Talking Setup

Set these in production:

```text
AT_USERNAME=your_username
AT_API_KEY=your_api_key
AT_SENDER_ID=your_sender_id
AT_ENABLE_REAL_SMS=true
SMS_SIMULATION_MODE=false
```

Expose the app with your deployed URL or ngrok. Configure callbacks in Africa's Talking:

```text
Incoming SMS: https://YOUR_DOMAIN/api/webhooks/sms
USSD:         https://YOUR_DOMAIN/api/webhooks/ussd
```

USSD callback fields supported: `sessionId`, `serviceCode`, `phoneNumber`, `text`. Responses use `CON` and `END`.

## Deployment Guide

For Render or Railway:

1. Create a PostgreSQL database.
2. Set all environment variables from `.env.example`.
3. Use `npm install` as the install command.
4. Use `npm run prisma:generate && npm run prisma:migrate -- --name deploy && npm run start` for first deploy, or run migrations as a separate release command.
5. Set Africa's Talking webhooks to your deployed URL.
6. Set `CORS_ORIGIN` to your dashboard domain.

## Demo Flow

1. Admin logs in and opens the dashboard.
2. Admin creates cargo from Kariakoo to Sinza.
3. API creates `PENDING` cargo, calculates commission and OTP.
4. Matching engine ranks available drivers and sends top-3 SMS offers.
5. Driver replies `YES SN204`; transaction assigns cargo to the first valid responder.
6. Other offers expire and other offered drivers return to `AVAILABLE`.
7. Driver sends `PICKED SN204`; cargo becomes `PICKED_UP`.
8. Driver sends `DELIVER SN204 8392`; OTP is verified.
9. Cargo becomes `DELIVERED`, revenue is recorded, trust score increases and SMS confirmations are sent.

## Tests

```bash
npm test
```
