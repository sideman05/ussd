# ShehenaNet USSD Testing Guide

This guide explains how to test the ShehenaNet USSD webhook locally and how to connect it to Africa's Talking.

## 1. Start The Backend

For local demo with SQLite:

```bash
cd /home/elly/hackthon/shehenanet-api
npm run local:setup
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

USSD webhook endpoint:

```text
POST http://localhost:5000/api/webhooks/ussd
```

There is also a GET version for quick browser testing:

```text
GET http://localhost:5000/api/webhooks/ussd?sessionId=test&serviceCode=*384*123%23&phoneNumber=+255626030989&text=
```

Africa's Talking sends USSD callbacks as form data with these fields:

```text
sessionId
serviceCode
phoneNumber
text
```

ShehenaNet responds with:

```text
CON message
END message
```

`CON` means continue the USSD session. `END` means close the session.

## 2. Test Main Menu

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-main-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text="
```

Expected response:

```text
CON Karibu ShehenaNet
1. Send package
2. Register as driver
3. Set available
4. Set offline
5. Confirm pickup
6. Confirm delivery
7. Help
```

Browser/GET version:

```text
http://localhost:5000/api/webhooks/ussd?sessionId=test-main-001&serviceCode=*384*123%23&phoneNumber=%2B255626030989&text=
```

## 3. Test Help Menu

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-help-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=7"
```

Expected response:

```text
END SMS commands: YES SN204, NO SN204, PICKED SN204, DELIVER SN204 8392, AVAILABLE KARIAKOO, OFFLINE.
```

## 4. Test Customer Send Package Flow

Use option `1` when a cargo owner wants to send a package. The customer's phone number is taken from `phoneNumber`.

Step 1, choose send package:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1"
```

Step 2, enter pickup area:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1*Kariakoo"
```

Step 3, enter dropoff area:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1*Kariakoo*Sinza"
```

Step 4, enter weight in kg:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1*Kariakoo*Sinza*120"
```

Step 5, choose vehicle type. Vehicle menu values are `1=Boda`, `2=Bajaji`, `3=Pickup`, `4=Truck`.

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1*Kariakoo*Sinza*120*3"
```

Step 6, enter delivery price:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1*Kariakoo*Sinza*120*3*12000"
```

Step 7, enter package description:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-package-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=1*Kariakoo*Sinza*120*3*12000*Katoni 5 za bidhaa"
```

Expected final response when drivers match:

```text
END Ombi limepokelewa #SN202. Tumetuma SMS offer kwa madereva 3. Tutakutaarifu dereva akikubali.
```

If no driver matches, the response will say an operator will follow up.

## 5. Test Driver Registration Flow

Use the same `sessionId` for every step in one registration session.

Step 1, choose register:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2"
```

Step 2, enter name:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2*Test Driver"
```

Step 3, choose vehicle type. Vehicle menu values are `1=Boda`, `2=Bajaji`, `3=Pickup`, `4=Truck`.

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2*Test Driver*3"
```

Step 4, enter capacity in kg:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2*Test Driver*3*500"
```

Step 5, enter current area:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2*Test Driver*3*500*Kariakoo"
```

Step 6, enter routes as comma-separated areas:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2*Test Driver*3*500*Kariakoo*Kariakoo,Sinza,Mbezi"
```

Step 7, enter plate number or `0` to skip:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-register-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=2*Test Driver*3*500*Kariakoo*Kariakoo,Sinza,Mbezi*T999XYZ"
```

Expected final response:

```text
END Usajili umekamilika. Operator atakuhakiki. Uko AVAILABLE kupata kazi zinazokufaa.
```

Note: New USSD drivers are created with `isVerified=false`. An admin must verify them before production matching rules should rely on verification.

## 6. Test Set Available

First call option 2:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-available-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=3"
```

Then enter area:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-available-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=3*Sinza"
```

Expected response:

```text
END Uko AVAILABLE eneo la Sinza. Tutakutumia kazi ikipatikana.
```

## 7. Test Set Offline

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-offline-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=4"
```

Expected response:

```text
END Uko OFFLINE. Tuma AVAILABLE ENEO ukiwa tayari kupata kazi.
```

## 8. Test Confirm Pickup

This requires the driver to have an assigned cargo. After a driver accepts an SMS offer with `YES SN204`, test pickup through USSD.

First choose pickup:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-pickup-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=5"
```

Then enter cargo code:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-pickup-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=5*SN204"
```

Expected success response:

```text
END Umethibitisha kuchukua #SN204. Ukifika, tuma DELIVER SN204 <OTP>.
```

If the cargo is not assigned to this driver, the response will explain the problem.

## 9. Test Confirm Delivery

This requires cargo status `PICKED_UP` and the correct OTP.

First choose delivery:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-delivery-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=6"
```

Then enter cargo code:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-delivery-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=6*SN204"
```

Then enter OTP:

```bash
curl -X POST http://localhost:5000/api/webhooks/ussd \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "sessionId=test-delivery-001" \
  -d "serviceCode=*384*123#" \
  -d "phoneNumber=+255626030989" \
  -d "text=6*SN204*8392"
```

Expected success response:

```text
END Delivery #SN204 imekamilika. Malipo yako: TZS 10800.
```

## 10. Verify Driver Was Created Or Updated

Login through the dashboard or call the protected API.

Login:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@shehenanet.test","password":"Password123!"}'
```

List drivers:

```bash
curl http://localhost:5000/api/drivers \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 11. Africa's Talking Live USSD Setup

Expose local backend with ngrok:

```bash
npm run ngrok
```

Set Africa's Talking USSD callback URL to:

```text
https://YOUR_NGROK_DOMAIN/api/webhooks/ussd
```

Use these callback settings:

```text
Method: POST
Content type: application/x-www-form-urlencoded
```

Then dial your Africa's Talking USSD service code from a test phone.

## 12. Common Issues

If you get `Cannot POST /api/webhooks/ussd`, confirm the backend is running on port `5000`.

If the response is JSON instead of plain text, make sure you are calling `/api/webhooks/ussd`, not another API endpoint.

If Africa's Talking shows timeout, confirm your public ngrok URL is active and points to port `5000`.

If registration says the driver already exists, use another phone number or delete/suspend the existing driver through the admin API.

If pickup or delivery fails, confirm the cargo is assigned to that driver and is in the correct lifecycle status.
