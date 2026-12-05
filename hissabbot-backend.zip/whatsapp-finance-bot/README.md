# AI WhatsApp Personal Finance Assistant
### Meta WhatsApp Cloud API (Test Number) + Groq + Supabase + Node/Express

A WhatsApp bot that lets users log expenses in plain English or Roman Urdu,
auto-detects bank transactions from Gmail, categorizes everything with AI,
and answers spending questions — all on a plain Node.js/Express backend
(no Firebase, no billing plan required). WhatsApp messaging uses Meta's
free WhatsApp Cloud API TEST NUMBER, as required for this project.

---

## 1. Architecture

```
                    USER
                     |
                     v
              WhatsApp App
                     |
                     v
        Meta WhatsApp Cloud API
              TEST NUMBER
                     |
                     v
           Node.js / Express
                     |
        +------------+------------+
        |            |            |
        v            v            v
    Supabase       Groq        Gmail API
   (Postgres)     (AI)       (bank emails)
        |            |            |
        +------------+------------+
                     |
                     v
        Meta WhatsApp Cloud API
                     |
                     v
                   USER
```

- **Meta WhatsApp Cloud API (Test Number)** — sends/receives WhatsApp messages via the official Graph API webhook. Free, but only numbers you add as "test recipients" in the Meta App Dashboard can message the bot during development.
- **Groq** — parses free-text messages and bank emails into structured transactions, and classifies finance questions.
- **Supabase** (Postgres) — stores users, expenses, processed emails, OAuth states.
- **Gmail API + Google OAuth** — reads bank notification emails from configured senders only.
- **node-cron** — polls Gmail every 5 minutes (near-real-time, not instant push).

---

## 2. Features

1. New-user onboarding over WhatsApp
2. Gmail connection via Google OAuth (no password ever asked/stored)
3. Bank sender-email configuration, multiple banks per user
4. Automatic bank transaction detection from Gmail
5. Manual expense/income entry in English or Roman Urdu
6. AI categorization via Groq
7. Supabase (Postgres) storage
8. Finance queries ("Food pe kitna kharch hua?")
9. Monthly/category spending summaries
10. Multi-user support with strict data isolation
11. Duplicate bank-email protection
12. WhatsApp transaction notifications

---

## 3. Folder Structure

```
whatsapp-finance-bot/
├── package.json
├── .env.example
├── .gitignore
├── server.js
│
├── config/
│   ├── constants.js
│   └── supabase.js
│
├── services/
│   ├── whatsappService.js     # Meta Cloud API send + webhook parsing/verification
│   ├── groqService.js         # Groq AI parsing
│   ├── gmailService.js        # Gmail OAuth + email fetching
│   └── dbService.js           # All Supabase reads/writes
│
├── handlers/
│   ├── onboardingHandler.js
│   ├── manualExpenseHandler.js
│   ├── financeQueryHandler.js
│   └── bankTransactionHandler.js
│
├── utils/
│   ├── messageRouter.js       # Routes each incoming message
│   └── helpers.js             # Formatting, date-range helpers
│
└── supabase/
    └── schema.sql             # Run this in Supabase SQL editor
```

---

## 4. Supabase Setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** → paste the contents of `supabase/schema.sql` → Run.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` key (⚠️ NOT the `anon` key) → `SUPABASE_SERVICE_ROLE_KEY`

The schema enables Row Level Security with **zero** client policies, so the
`anon` key can access nothing. Only your server, using the `service_role`
key, can read/write — this is the Supabase equivalent of Firebase Admin SDK
privileges.

---

## 5. Meta WhatsApp Cloud API — TEST NUMBER Setup

1. Go to [developers.facebook.com](https://developers.facebook.com) and create a **Meta Developer account** (if you don't have one).
2. Create a new **Meta App** → type **Business**.
3. In the app dashboard, add the **WhatsApp** product.
4. Under WhatsApp → **API Setup**, you'll see a free **Test Number** already provisioned — no purchase or business verification needed for development.
5. Copy:
   - `Phone number ID` → `WHATSAPP_PHONE_NUMBER_ID`
   - `Temporary access token` (valid 24h) → `WHATSAPP_TOKEN` for quick testing. For anything longer-lived, generate a **permanent token** via a System User in Business Settings (see step 8).
6. Choose your own random string for `WEBHOOK_VERIFY_TOKEN` (you invent this — Meta doesn't give it to you).
7. **Add test recipients**: under API Setup → "To", click **Manage phone number list** and add every WhatsApp number that should be able to message the bot (your own number, testers' numbers). During development, *only* numbers on this list can talk to the Test Number.
8. **Configure the webhook**: WhatsApp → Configuration →
   - Callback URL: `https://your-deployed-domain.com/whatsappWebhook`
   - Verify token: the same string you put in `WEBHOOK_VERIFY_TOKEN`
   - Click **Verify and save** (this triggers the `GET /whatsappWebhook` handshake already implemented in `server.js`)
   - Under **Webhook fields**, subscribe to `messages`.

Notes specific to the Test Number:
- It's free and requires no business verification, but message volume and
  the test-recipient list are limited — fine for development/demoing, not
  for a public launch.
- The temporary access token expires every 24 hours; regenerate it (or set
  up a permanent System User token) whenever calls start failing with an
  auth error.
- No separate WhatsApp server is created — Express's `/whatsappWebhook`
  route is the only thing Meta talks to.

---

## 6. Groq Setup

1. Get an API key at [console.groq.com](https://console.groq.com).
2. Set `GROQ_API_KEY`.
3. Set `GROQ_MODEL` to a currently-supported Groq model (check
   [console.groq.com/docs/models](https://console.groq.com/docs/models) for
   the latest — e.g. a Llama 3.3 70B variant). Don't hardcode an old/retired
   model name; keep it configurable via env var as already wired up in
   `groqService.js`.

---

## 7. Google Cloud / Gmail OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com) → create a project.
2. Enable the **Gmail API**.
3. Configure the **OAuth consent screen** (External, add your test users while in testing mode).
4. Create an **OAuth Client ID** (type: Web application).
   - Authorized redirect URI: `https://your-deployed-domain.com/auth/gmail/callback`
5. Copy the Client ID/Secret into:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GMAIL_REDIRECT_URI`

Only `gmail.readonly` scope is requested. No password is ever asked for or
stored — only an OAuth refresh token, used for background polling.

---

## 8. Environment Variables

Copy `.env.example` to `.env` and fill in every value:

```
PORT
BASE_URL

WHATSAPP_TOKEN
WHATSAPP_PHONE_NUMBER_ID
WEBHOOK_VERIFY_TOKEN
GRAPH_API_VERSION

GROQ_API_KEY
GROQ_MODEL

SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY

GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GMAIL_REDIRECT_URI
```

Never commit `.env` — it's already in `.gitignore`.

---

## 9. Local Installation

```powershell
git clone <your-repo-url>
cd whatsapp-finance-bot
npm install
copy .env.example .env
# now edit .env with your real values
npm run dev
```

Use a tunnel (e.g. `ngrok http 3000`) to get a public HTTPS URL for local
testing, and point Meta's webhook callback URL + Google's redirect URI at
that tunnel URL while developing. Re-verify the webhook in the Meta
dashboard each time the tunnel URL changes.

---

## 10. Deployment

Deploy anywhere that runs plain Node.js (Render, Railway, Fly.io, a VPS,
etc) — there's no Firebase-specific step, since this is a normal Express
app:

```powershell
npm install
npm start
```

Set all variables from `.env.example` in your host's environment/secrets
manager (never in code). Point:
- Meta webhook callback URL → `https://<your-host>/whatsappWebhook` (re-verify in the Meta dashboard after deploying)
- Google OAuth redirect URI → `https://<your-host>/auth/gmail/callback`

---

## 11. Testing

**Test 1 — Onboarding**
Send `Hi` → onboarding starts, Gmail OAuth link is sent.

**Test 2 — Manual expense**
Send `Aaj KFC pe 1200 kharch hue` → expense saved in Supabase, confirmation sent.

**Test 3 — Finance query**
Send `Food pe kitna kharch hua?` → Supabase is queried and totaled, response sent.

**Test 4 — Bank email**
Bank sends a transaction email from a configured sender → next cron run (≤5 min)
detects it, Groq parses it, Supabase saves it, WhatsApp alert is sent.

**Test 5 — Duplicate protection**
Same Gmail message exists on the next poll → skipped because its `message_id`
is already in `processed_emails`.

---

## 12. Manual Webhook Testing (curl / Postman)

**Webhook verification (what Meta calls once when you save the webhook URL):**
```
GET https://your-deployed-domain.com/whatsappWebhook?hub.mode=subscribe&hub.verify_token=YOUR_WEBHOOK_VERIFY_TOKEN&hub.challenge=12345
```
Expected: `200 OK` with body `12345` echoed back.

**Simulate an incoming WhatsApp message:**
```
POST https://your-deployed-domain.com/whatsappWebhook
Content-Type: application/json

{
  "object": "whatsapp_business_account",
  "entry": [{
    "changes": [{
      "value": {
        "messaging_product": "whatsapp",
        "metadata": { "phone_number_id": "YOUR_PHONE_NUMBER_ID" },
        "messages": [{
          "from": "923001234567",
          "id": "wamid.TEST123",
          "type": "text",
          "text": { "body": "Aaj KFC pe 1200 kharch hue" }
        }]
      },
      "field": "messages"
    }]
  }]
}
```

**Health check:**
```
GET https://your-deployed-domain.com/
```

**Start Gmail OAuth manually:**
```
GET https://your-deployed-domain.com/auth/gmail?userId=923001234567
```

---

## 13. Security Notes

- Gmail password is never requested or stored — only an OAuth refresh token.
- WhatsApp `from` number is the only trusted source of `userId` — never
  trust anything the AI returns as an identifier.
- Supabase `service_role` key is used server-side only, never exposed to
  any client; RLS blocks all direct client access.
- OAuth `state` is a random UUID (never the raw WhatsApp number), expires
  after 15 minutes, and is deleted once consumed.
- All secrets live in environment variables, never in code, and `.env` is
  git-ignored.

---

## 14. Troubleshooting

| Symptom | Likely cause |
|---|---|
| Webhook verification fails (403) | `WEBHOOK_VERIFY_TOKEN` in `.env` doesn't match what you typed in the Meta dashboard |
| Webhook receives nothing | Webhook not subscribed to the `messages` field, or the sending number isn't in your Test Number's recipient list |
| `sendWhatsAppMessage` fails with an auth error | The temporary access token expired (24h) — regenerate it, or set up a permanent System User token |
| Gmail OAuth fails with no refresh token | You've already granted access before; revoke at [myaccount.google.com/permissions](https://myaccount.google.com/permissions) and reconnect (`prompt=consent` is already set in code, this should be rare) |
| Bank emails never turn into expenses | Sender email in `banks`/`bank_senders` doesn't exactly match the bank's real sending address — check the raw email header |
| Groq returns unexpected text | Verify `GROQ_MODEL` is a currently valid model id in your Groq account |
| "Row level security" errors from Supabase | You used the `anon` key instead of `service_role` in `SUPABASE_SERVICE_ROLE_KEY` |
