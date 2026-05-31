# ShehenaNet SMS Callback Guide

This guide shows how to configure Africa's Talking SMS callbacks so drivers can receive offers and reply with SMS commands like `YES SN204`, `PICKED SN204`, and `DELIVER SN204 8392`.

## 1. What SMS Does In ShehenaNet

ShehenaNet uses SMS for drivers because drivers do not need smartphones.

Main SMS flows:

- Backend sends job offers to top 3 matched drivers.
- Driver replies `YES SN204` to accept.
- First valid driver gets the job.
- Other offers expire automatically.
- Driver sends `PICKED SN204` after pickup.
- Driver sends `DELIVER SN204 8392` after delivery using customer OTP.
- Driver can send `AVAILABLE KARIAKOO` or `OFFLINE`.

## 2. Required Backend Endpoints

Incoming SMS callback:

```text
POST /api/webhooks/sms
```

SMS logs endpoint for admin dashboard/API:

```text
GET /api/sms/logs
```

Health check:

```text
GET /health
```

## 3. Start Backend Locally

For local demo with SQLite:

```bash
cd /home/elly/hackthon/shehenanet-api
npm run local:setup
npm run dev
```

Confirm backend is running:

```bash
curl http://localhost:5000/health
```

Expected response includes:

```json
{
  "status": "up"
}
```

## 4. Configure Africa's Talking Credentials

Set these in `.env`:

```text
AT_USERNAME=sandbox
AT_API_KEY=YOUR_AFRICAS_TALKING_API_KEY
AT_SENDER_ID=
AT_ENABLE_REAL_SMS=true
SMS_SIMULATION_MODE=false
```

Use `sandbox` only for Africa's Talking sandbox. If you are using a live Africa's Talking app, replace `AT_USERNAME` with your real Africa's Talking username.

Restart backend after changing `.env`:

```bash
npm run dev
```

Check SMS mode:

```bash
curl http://localhost:5000/health
```

Expected:

```json
{
  "smsMode": "africastalking"
}
```

## 5. Start Ngrok

In a second terminal:

```bash
cd /home/elly/hackthon/shehenanet-api
npm run ngrok
```

Ngrok will show a public HTTPS URL like:

```text
https://1b07-154-74-193-84.ngrok-free.app
```

Your SMS callback URL becomes:

```text
https://YOUR_NGROK_URL/api/webhooks/sms
```

Example:

```text
https://1b07-154-74-193-84.ngrok-free.app/api/webhooks/sms
```

Verify the public backend works:

```bash
curl https://YOUR_NGROK_URL/health
```

## 6. Set Callback URL In Africa's Talking

Open Africa's Talking dashboard:

```text
https://account.africastalking.com/
```

Steps:

1. Login to Africa's Talking.
2. Select your app.
3. If testing sandbox, switch to Sandbox.
4. Go to `SMS`.
5. Find `Callback URLs`, `Incoming Messages`, or `SMS Callback URL` depending on your dashboard version.
6. Set incoming SMS callback URL to:

```text
https://YOUR_NGROK_URL/api/webhooks/sms
```

7. Set method to `POST` if the dashboard asks.
8. Save changes.

Important: free ngrok URLs change when you restart ngrok. Every time the URL changes, update the Africa's Talking callback URL.

## 7. Africa's Talking Incoming SMS Payload

Africa's Talking sends form data similar to:

```text
from=+255712345678
to=12345
text=YES SN204
date=2026-05-30T10:00:00.000Z
id=ATXid_xxxxx
linkId=xxxxx
```

The ShehenaNet backend accepts any of these message fields:

```text
text
message
body
```

And any of these phone fields:

```text
from
phone
msisdn
sender
```

## 8. Test Callback Locally With Curl

You can simulate Africa's Talking before configuring the dashboard.

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "id=test-sms-001" \
  -d "from=+255712345678" \
  -d "text=HELP"
```

Expected response:

```json
{
  "success": true,
  "message": "SMS processed"
}
```

The backend will send a reply SMS with the help commands.

## 9. Test Public Ngrok Callback

```bash
curl -X POST https://YOUR_NGROK_URL/api/webhooks/sms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "id=test-sms-ngrok-001" \
  -d "from=+255712345678" \
  -d "text=HELP"
```

If this works, Africa's Talking should also be able to call your callback.

## 10. Supported Driver SMS Commands

```text
HELP
AVAILABLE KARIAKOO
OFFLINE
YES SN204
NO SN204
PICKED SN204
DELIVER SN204 8392
```

Command details:

```text
AVAILABLE KARIAKOO
```

Sets driver status to `AVAILABLE` and current area to `Kariakoo`.

```text
OFFLINE
```

Sets driver status to `OFFLINE`.

```text
YES SN204
```

Accepts a pending offer for cargo `SN204`.

```text
NO SN204
```

Rejects a pending offer.

```text
PICKED SN204
```

Confirms cargo pickup after the job is assigned.

```text
DELIVER SN204 8392
```

Confirms delivery using the customer's OTP.

## 11. Full Demo Flow With SMS

### Step 1: Login Admin

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@shehenanet.test","password":"Password123!"}'
```

Copy the token from the response.

### Step 2: Make Driver Available

Use a seeded driver phone, for example `+255712345678`.

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "id=sms-available-001" \
  -d "from=+255712345678" \
  -d "text=AVAILABLE KARIAKOO"
```

### Step 3: Create Cargo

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
    "customerPhone":"+255626030989",
    "description":"Katoni 5 za bidhaa"
  }'
```

The backend will send SMS offers to top matched drivers.

### Step 4: Driver Accepts Job

Replace `SN204` with the cargo code returned by the cargo creation response.

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "id=sms-yes-001" \
  -d "from=+255713438707" \
  -d "text=YES SN202"
```

Expected behavior:

- Cargo becomes `ASSIGNED`.
- Driver becomes `ASSIGNED`.
- Other offers expire.
- Customer receives driver info and OTP.

### Step 5: Driver Confirms Pickup

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "id=sms-picked-001" \
  -d "from=+255713438707" \
  -d "text=PICKED SN204"
```

Expected behavior:

- Cargo becomes `PICKED_UP`.
- Driver becomes `IN_TRANSIT`.
- Customer receives pickup update.

### Step 6: Driver Confirms Delivery

Use the OTP sent to the customer.

```bash
curl -X POST http://localhost:5000/api/webhooks/sms \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "id=sms-deliver-001" \
  -d "from=+255712345678" \
  -d "text=DELIVER SN204 8392"
```

Expected behavior:

- Cargo becomes `DELIVERED`.
- Driver becomes `AVAILABLE`.
- Revenue is recorded.
- Customer receives delivery confirmation.
- Driver receives earning message.

## 12. View SMS Logs

Login first, then call:

```bash
curl http://localhost:5000/api/sms/logs \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Filter by direction:

```bash
curl "http://localhost:5000/api/sms/logs?direction=INBOUND" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Filter by phone:

```bash
curl "http://localhost:5000/api/sms/logs?phone=+255712345678" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 13. Important Notes

If using Africa's Talking sandbox, you may need to use sandbox-approved test phone numbers or the simulator in the Africa's Talking dashboard.

If using live SMS, make sure your Africa's Talking account has SMS credits and the sender ID is approved if you set `AT_SENDER_ID`.

If `SMS_SIMULATION_MODE=true`, the backend will not send real SMS even if `AT_ENABLE_REAL_SMS=true`.

If the same incoming SMS has the same `id` or provider message ID, ShehenaNet treats it as duplicate and ignores it. This prevents double assignment.

## 14. Troubleshooting

If Africa's Talking callback fails:

```bash
curl https://YOUR_NGROK_URL/health
```

If that fails, restart backend and ngrok.

If backend receives callback but driver is not found, confirm the driver phone number exists in `/api/drivers` and is normalized to `+255...` format.

If `YES SN204` fails, confirm:

- Cargo code exists.
- Cargo status is `OFFERED` or `PENDING`.
- Driver has a `PENDING` offer.
- Offer has not expired.
- Driver phone matches the offer driver.

If real SMS is not sent, confirm:

- `AT_ENABLE_REAL_SMS=true`
- `SMS_SIMULATION_MODE=false`
- `AT_USERNAME` is correct
- `AT_API_KEY` is correct
- Africa's Talking account has SMS access and credits
- Backend logs do not show provider errors
