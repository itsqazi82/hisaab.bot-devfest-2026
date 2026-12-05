<div align="center">

# 🟦🟥🟨🟩 Hisaab.Bot

### Aap ka paisa, aap ki zubaan mein.

**A WhatsApp finance assistant for Pakistan that automates expense tracking.** Log expenses in Roman Urdu, by voice note or receipt photo, auto-detect bank transactions from Gmail, and ask spending questions, all inside one WhatsApp chat.

[![DevFest Hackathon 2026](https://img.shields.io/badge/DevFest-Hackathon%202026-4285F4?style=for-the-badge)](#)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-Cloud%20API-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](#)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](#)
[![Groq](https://img.shields.io/badge/Groq-LLM%20%7C%20Vision%20%7C%20Whisper-EA4335?style=for-the-badge)](#)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](#)
[![Gmail API](https://img.shields.io/badge/Gmail%20API-read--only-4285F4?style=for-the-badge&logo=gmail&logoColor=white)](#)
[![Netlify](https://img.shields.io/badge/Website-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](#)

[🌐 Live Website]([https://YOUR-SITE.netlify.app](https://hisaabbot.netlify.app/)) · [📄 Sample Report](frontend/Hisaab_Bot_Money_Report_Nov_2026.pdf) · [🎤 Pitch Deck](frontend/Hisaab_Bot_Pitch.pdf) · [🛠 Setup](#-backend-setup)


VIDEO LINKS: https://drive.google.com/drive/folders/11HSL1FiXTDdK0nX6G28nqUWY4aVEu4YI

![Hisaab.Bot website](docs/screenshots/hero.png)

</div>

---

## 📌 Table of Contents

- [The Problem](#-the-problem)
- [Our Solution](#-our-solution)
- [Project Status at a Glance](#-project-status-at-a-glance)
- [What Works Today (Backend)](#-what-works-today-backend)
- [Known Issues and Fixes](#-known-issues-and-fixes)
- [Not Built Yet](#-not-built-yet)
- [Why Not ChatGPT or a Bank App?](#-why-not-chatgpt-or-a-bank-app)
- [Architecture](#-architecture)
- [Repository Structure](#-repository-structure)
- [Backend Setup](#-backend-setup)
- [Environment Variables](#-environment-variables)
- [API Endpoints](#-api-endpoints)
- [Database Schema](#-database-schema)
- [Testing the Bot](#-testing-the-bot)
- [Website (Frontend)](#-website-frontend)
- [Monthly PDF Report and Pitch Deck](#-monthly-pdf-report-and-pitch-deck)
- [What Is Real and What Is Simulated](#-what-is-real-and-what-is-simulated)
- [Security](#-security)
- [Troubleshooting](#-troubleshooting)
- [Target Audience](#-target-audience)
- [Pilot and Success Metrics](#-pilot-and-success-metrics)
- [Roadmap](#-roadmap)
- [Team](#-team)

---

## ❓ The Problem

> **"Mera paisa kahan gaya?"** Nobody in Pakistan has one place that answers this.

| Source | What happens today |
|---|---|
| 🏦 **Bank account** | Alerts arrive by email or SMS and are never added up |
| 📱 **Wallets** | Each app shows only its own history |
| 🧾 **Receipts** | Paper slips end up in a pocket or the bin |
| 💵 **Cash** | Chai, rickshaw, lunch: no record at all |

**The hidden problem: Person → Person.** A bank app shows `IBFT CR 0300-xxxx567 RAZA M`, but never tells you whether that Rs 1,200 came from a **rider**, a **friend** or a **customer**.

- **99.1M** branchless-banking app users (FY26)
- **30.4M** bank mobile-app users (FY26)

<sub>Source: State Bank of Pakistan, Annual Payment Systems Review FY26. One person can use more than one app.</sub>

---

## 💡 Our Solution

**Hisaab.Bot** lives inside **WhatsApp**: no new app and no new habit.

- **⚡ Auto-detection of transactions:** bank alert emails are read from Gmail every 5 minutes and saved automatically.
- **💬 Text, voice or photo:** Roman Urdu messages, voice notes (Whisper) and receipt photos (Vision OCR) become ledger entries.
- **📊 Ask anything:** *"Food pe kitna kharch hua?"* Totals come from the **database**, never from AI arithmetic.
- **⇄ Person-to-Person (P2P) tracking** *(in progress)*: know **who paid whom** (Rider, Dost, Customer, Family, Bill).

---

## 🚦 Project Status at a Glance

| Area | Status | Notes |
|---|:---:|---|
| WhatsApp webhook (verify + receive) | ✅ | Text, image and audio |
| Onboarding over WhatsApp | ✅ | Gmail (optional) → bank name → bank sender email |
| Manual expense / income (English + Roman Urdu) | ✅ | Groq LLM; understands *5 hazar* and *1.2k* |
| Receipt OCR | ✅ | Single receipt **or** handwritten list of expenses |
| Voice notes | ✅ | Groq Whisper, then handled like a typed message |
| Finance questions | ✅ | Monthly total, category, income, balance, summary, recent, last |
| Duplicate email protection | ✅ | `processed_emails` table |
| Gmail OAuth (read-only) | ⚠️ | Needs [Fix #1](#fix-1--add-the-missing-gmail_connected_at-column) (missing DB column) |
| **Auto-detection of bank transactions** | ⚠️ | Cron every 5 min, works after [Fix #1](#fix-1--add-the-missing-gmail_connected_at-column) |
| Multiple banks per user | ⚠️ | Works in onboarding; "add another bank" later needs [Fix #2](#fix-2--make-add-another-bank-work-after-onboarding) |
| **P2P labels** (who paid whom) | ❌ | Party name is saved as `merchant`; labels and people memory are not built |
| Unknown payee alerts · savings target · reports · edit/undo | ❌ | Not built yet |
| Website (landing page + interactive demo) | ✅ | Static, responsive, Netlify-ready |
| Pitch deck (PDF + PPTX) and sample PDF report | ✅ | In `frontend/` |
| Website connected to the live bot | ❌ | The website is a showcase with scripted chats |
| Automated tests | ❌ | None yet |

**Legend:** ✅ working · ⚠️ works with a fix or has a gap · ❌ not built yet

---

## ✅ What Works Today (Backend)

### 1. Onboarding
```
👤 Hi
🤖 👋 Welcome to AI Finance Assistant!
🤖 📧 Step 1/2: Connect Gmail (Google link), or type "skip"
🤖 🏦 Step 2/2: Aap kis bank ko track karna chahte hain?   👤 Meezan
🤖 📩 Bank emails kis sender se aati hain?                   👤 no-reply@meezanbank.com
🤖 🎉 Setup complete!
```
Gmail is optional (`skip`, `no`, `nahi`, `later`, `baad mein`). The user can type `connect gmail` later.

### 2. Auto-detection of bank transactions
- `node-cron` runs **every 5 minutes** for users with Gmail connected.
- It searches **only** emails `from:` the configured bank senders, up to 25 per run.
- Groq separates real debits and credits from statements, promotions and OTPs.
- The bot saves the transaction and alerts the user:
  ```
  🏦 New Transaction Alert
  💸 PKR 2,340 · 🏪 KW&SC · 📄 Bills · 💳 Expense
  ✅ Automatically recorded.
  ```

### 3. Manual entry
```
Aaj KFC pe 1200 kharch hue   → ✅ Expense added! PKR 1,200 · KFC · 🍔 Food
Salary 100000 received       → ✅ Income added!  PKR 100,000
```

### 4. Receipt OCR
- **A printed receipt** becomes one expense with the **total** amount.
- **A handwritten or typed list** (`Medicine = 7000`, `Food = 4000`…) becomes one expense per line, with the total line skipped.

### 5. Voice notes
The audio is transcribed with `whisper-large-v3-turbo` and then routed like typed text, so it works for both adding expenses and asking questions.

### 6. Finance questions

| Ask | Intent |
|---|---|
| `Is month total expense?` | `monthly_total` |
| `Food pe kitna kharch hua?` | `category_total` |
| `Is month income kitni?` | `monthly_income` |
| `Balance kya hai?` | `balance` |
| `September ka summary` | `monthly_summary` (also `last_month`, `today`) |
| `Recent expenses dikhao` | `recent_transactions` (last 5) |
| `Last transaction?` | `last_transaction` |
| `help` | help menu |

**Categories:** Food · Transport · Petrol · Shopping · Bills · Entertainment · Health · Education · Mobile · Bank Fees · Income · Other

---

## ⚠️ Known Issues and Fixes

Found by reading the current code. **Fix #1 and #2 matter most for the demo.**

### Fix #1 · Add the missing `gmail_connected_at` column
**Problem:** `server.js` writes `gmail_connected_at` and `bankTransactionHandler.js` reads it, but `schema.sql` never creates the column.

**Effect:** Gmail connect fails with *"Something went wrong"*, so auto-detection finds nothing.

**Fix:** run this in the Supabase SQL editor and add it to `schema.sql`:
```sql
alter table users add column if not exists gmail_connected_at timestamptz;
```

### Fix #2 · Make "add another bank" work after onboarding
**Problem:** `startAddBankFlow()` changes `onboarding_step`, but `messageRouter.js` only continues onboarding while `onboarding_complete` is `false`. The bank-name reply goes to Groq instead and fails.

**Fix:** in `backend/utils/messageRouter.js`:
```js
if (!user.onboarding_complete || user.onboarding_step !== ONBOARDING_STEPS.DONE) {
  const consumed = await onboardingHandler.continueOnboarding(user, text);
  if (consumed) return;
}
```

### Fix #3 · Add `.env.example`
The repo has no `.env.example`. Use the one in [Environment Variables](#-environment-variables), and **never commit the real `.env`**.

### Fix #4 · Validate the date the AI returns
If Groq returns `transactionDate: "yesterday"`, Postgres rejects the insert and the user gets **no reply**.
```js
function safeDate(v) {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toISOString() : new Date().toISOString();
}
```
Use `safeDate(parsed.transactionDate)` and wrap `db.createExpense()` in `try/catch`.

### Fix #5 · Small improvements

| Issue | Suggested change |
|---|---|
| Voice entries are saved with `source = 'manual'` | Pass `'voice'` through to `manualExpenseHandler` |
| Vision model ID is hard-coded in `groqService.js` | Read it from `GROQ_VISION_MODEL`, and check that the ID exists in your Groq account |
| Month ranges use the server's timezone | Set `TZ=Asia/Karachi` on the server |
| The WhatsApp temporary token expires every 24h | Use a permanent System User token for demos |

---

## ❌ Not Built Yet

These are shown in the **pitch and website** as the product vision, but are **not in the backend yet**:

| Feature | What's needed |
|---|---|
| **P2P labels** (Rider, Dost, Customer, Family, Bill) | A `people` table + *"RAZA M kaun hai?"* reply step |
| **"Ask about this"** on bank alerts | A WhatsApp interactive button + reply handler |
| **Who paid whom** (`kis ne paise bheje?`) | Intents that group by person |
| **Unknown payee alert** | Flag first-time names on bank alerts |
| **"Water bill diya?"** | A bill-check intent |
| **Savings target** (25% rule) | A `savings_pct` column + intent |
| **Weekly report / monthly PDF** | A Sunday cron job + HTML → PDF sent as a WhatsApp document |
| **Edit / undo** | Track the last entry per user |
| **SMS alerts, wallets, statement import, tax estimate** | Future phases |

---

## 🤖 Why Not ChatGPT or a Bank App?

| Question | General AI chatbot | Bank mobile app | **Hisaab.Bot** |
|---|---|---|---|
| Logs spending without being asked | ❌ Waits for you | ❌ No cash logging | ✅ Auto-detects bank alerts every 5 min |
| Bank, cash and receipts in one place | ❌ Only what you paste | ❌ Its own account only | ✅ One ledger with every source |
| Exact totals by category | ❌ Can miscount | ❌ Limited filters | ✅ Database query |
| Who paid me: rider, friend or customer? | ❌ No access | ❌ Raw name or number | ⏳ P2P labels (in progress) |
| Is this transaction unknown? | ❌ No history | ❌ No flag | ⏳ Planned |

---

## 🏗 Architecture

```mermaid
flowchart LR
    U[👤 User<br/>WhatsApp] <--> M[Meta WhatsApp<br/>Cloud API]
    M -- webhook --> E[Node.js / Express]
    E --> R[messageRouter]
    R --> H1[Onboarding]
    R --> H2[Manual entry]
    R --> H3[Finance questions]
    R --> H4[Receipt OCR]
    R --> H5[Voice]
    H2 & H3 & H4 & H5 --> G[Groq<br/>LLM · Vision · Whisper]
    H1 & H2 & H3 & H4 --> S[(Supabase<br/>Postgres)]
    C[⏱ node-cron<br/>every 5 min] --> B[Bank email handler]
    B --> GM[Gmail API<br/>read-only]
    B --> G
    B --> S
    E -- replies --> M
    W[🌐 Website<br/>Netlify] -. showcase only .- U
```

**Message routing**

```mermaid
flowchart TD
    A[Incoming message] --> D{Type}
    D -- image --> E[Receipt OCR → save]
    D -- audio --> F[Whisper transcript] --> G
    D -- text --> G{Onboarding done?}
    G -- no --> G1[Continue onboarding]
    G -- yes --> H{Command?}
    H -- add bank / connect gmail / help --> H1[Handle command]
    H -- other --> I[Groq intent]
    I -- question --> I1[Query Supabase → reply]
    I -- expense / income / unknown --> I2[Parse → save → confirm]
```

---

## 📁 Repository Structure

> Recommended layout for this repo. Adjust the paths if yours differ.

```
hisaab-bot/
├── README.md
├── .env.example                      # template, copy it to backend/.env
├── docs/
│   └── screenshots/                  # images used in this README
│
├── backend/                          # WhatsApp bot (Node.js)
│   ├── server.js                     # Express, webhook, Gmail OAuth, 5-min cron
│   ├── package.json
│   ├── config/        constants.js · supabase.js
│   ├── services/      whatsappService · groqService · gmailService · dbService
│   ├── handlers/      onboarding · manualExpense · financeQuery · receipt · voice · bankTransaction
│   ├── utils/         messageRouter.js · helpers.js
│   └── supabase/      schema.sql
│
└── frontend/                         # Website + pitch material
    ├── Hisaab_Bot_Pitch.pdf
    ├── Hisaab_Bot_Pitch.pptx
    ├── Hisaab_Bot_Money_Report_Nov_2026.pdf
    └── website/                      # ← Netlify publishes this folder
        ├── index.html · style.css · script.js · netlify.toml
        └── assets/
            ├── hero-chat.html        # interactive WhatsApp demo (iframe)
            ├── Hisaab_Bot_Money_Report_Nov_2026.pdf
            └── report-page-1.jpg · report-page-2.jpg
```

---

## 🛠 Backend Setup

### Prerequisites
- **Node.js 18+**
- A Meta Developer account (WhatsApp Cloud API Test Number)
- A Groq API key
- A Supabase project
- A Google Cloud project (Gmail API)
- **ngrok** for local testing

### 1. Install
```bash
git clone https://github.com/YOUR-USERNAME/hisaab-bot.git
cd hisaab-bot/backend
npm install
cp ../.env.example .env        # Windows: copy ..\.env.example .env
```

### 2. Supabase
1. Create a project, open the **SQL Editor**, and run `backend/supabase/schema.sql`.
2. **Then run Fix #1:**
   ```sql
   alter table users add column if not exists gmail_connected_at timestamptz;
   ```
3. Copy the `Project URL` and the **`service_role`** key into `.env`. Do not use the `anon` key.

### 3. Meta WhatsApp Cloud API (Test Number)
1. On developers.facebook.com, create an app (Business) and add **WhatsApp**.
2. Copy the **Phone number ID** and an **access token**.
3. Add tester numbers under **Manage phone number list**.
4. Under **Configuration → Webhook**, set the callback URL to `https://<host>/whatsappWebhook`, set the verify token to `WEBHOOK_VERIFY_TOKEN`, and subscribe to **`messages`**.

### 4. Groq
Create a key at [console.groq.com](https://console.groq.com), and set `GROQ_API_KEY` and `GROQ_MODEL`.

### 5. Google Cloud (Gmail)
1. Enable the **Gmail API**.
2. Set the OAuth consent screen to **External** and add testers as **Test users**.
3. Create an OAuth Client (Web) with redirect URI `https://<host>/auth/gmail/callback`.

> `gmail.readonly` is a restricted scope. Test users work as-is; a public launch needs Google's verification.

### 6. Run
```bash
npm run dev            # development (nodemon)
ngrok http 3000        # in a second terminal, then use this URL in Meta and Google
```

### 7. Deploy
Any Node host that keeps the process running (Render, Railway, Fly.io or a VPS) works, because the cron job runs inside the server.
```bash
npm install && npm start
```
Add the env variables, and set `TZ=Asia/Karachi`.

---

## 🔐 Environment Variables

| Variable | Required | Description |
|---|:---:|---|
| `PORT` | | Default `3000` |
| `BASE_URL` | | Public server URL |
| `WHATSAPP_PHONE_NUMBER_ID` | ✅ | Meta → WhatsApp → API Setup |
| `WHATSAPP_TOKEN` | ✅ | Temporary (24h) or System User token |
| `GRAPH_API_VERSION` | | Default `v21.0` |
| `WEBHOOK_VERIFY_TOKEN` | ✅ | Any secret string |
| `GROQ_API_KEY` | ✅ | Groq key |
| `GROQ_MODEL` | | Default `llama-3.3-70b-versatile` |
| `SUPABASE_URL` | ✅ | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | **Service role** key (server only) |
| `GOOGLE_CLIENT_ID` | ✅* | OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | ✅* | OAuth client secret |
| `GMAIL_REDIRECT_URI` | ✅* | `https://<host>/auth/gmail/callback` |

<sub>* Needed for Gmail auto-detection.</sub>

**`.env.example`**
```env
# ---------- SERVER ----------
PORT=3000
BASE_URL=https://your-host.example.com

# ---------- META WHATSAPP CLOUD API (TEST NUMBER) ----------
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_TOKEN=
GRAPH_API_VERSION=v21.0
WEBHOOK_VERIFY_TOKEN=

# ---------- GROQ (AI) ----------
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile

# ---------- SUPABASE ----------
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# ---------- GOOGLE OAUTH / GMAIL ----------
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GMAIL_REDIRECT_URI=https://your-host.example.com/auth/gmail/callback
```

> 🚨 **Never push `.env`.** If it was ever shared, rotate the WhatsApp token, Groq key, Supabase service role key and Google client secret.

---

## 🌐 API Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | Health check |
| `GET` | `/whatsappWebhook` | Meta webhook verification |
| `POST` | `/whatsappWebhook` | Incoming WhatsApp messages |
| `GET` | `/auth/gmail?userId=92300…` | Start Google OAuth (testing) |
| `GET` | `/auth/gmail/callback` | Google OAuth redirect |

---

## 🗄 Database Schema

| Table | Purpose | Key columns |
|---|---|---|
| `users` | One row per WhatsApp number | `whatsapp_id`, `gmail_connected`, `gmail_refresh_token`, `gmail_connected_at` *(Fix #1)*, `banks`, `bank_senders`, `onboarding_step` |
| `expenses` | Ledger (expense **and** income) | `amount`, `merchant`, `category`, `transaction_type`, `source` (`manual` · `bank_email` · `receipt_ocr`), `transaction_date` |
| `processed_emails` | Duplicate protection | `message_id`, `user_id` |
| `oauth_states` | OAuth CSRF protection | `state`, `user_id`, `created_at` |

RLS is **on** with **zero policies**, so only the server's service role key can access the data.

---

## 🧪 Testing the Bot

| # | Send | Expected |
|---|---|---|
| 1 | `Hi` | Welcome message + Gmail link |
| 2 | `skip` | Setup complete |
| 3 | `Aaj KFC pe 1200 kharch hue` | `✅ Expense added! PKR 1,200` |
| 4 | `Food pe kitna kharch hua?` | Food total this month |
| 5 | Receipt photo | `📸 Receipt se expense add ho gaya!` |
| 6 | Voice note *"petrol 2500"* | Transcribed and saved |
| 7 | Bank email (after Fix #1 + bank sender) | `🏦 New Transaction Alert` within 5 min |

```bash
# Webhook verification
curl "http://localhost:3000/whatsappWebhook?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=12345"

# Simulate a message
curl -X POST http://localhost:3000/whatsappWebhook -H "Content-Type: application/json" \
  -d '{"object":"whatsapp_business_account","entry":[{"changes":[{"value":{"messaging_product":"whatsapp","messages":[{"from":"923001234567","id":"wamid.TEST1","type":"text","text":{"body":"Aaj KFC pe 1200 kharch hue"}}]},"field":"messages"}]}]}'
```

---

## 🌐 Website (Frontend)

A static landing page (HTML, CSS, JS) that explains the whole project. No build step is needed.

| Section | What it shows |
|---|---|
| **Hero** | Name, ⚡ Auto-detection and ⇄ P2P badges, CTAs, **interactive WhatsApp phone** |
| **Stats · Problem** | SBP numbers, the four money sources and the Person → Person problem |
| **Features · P2P** | Two core powers + 6 features; Water Board, Rider, Dost and Unknown examples |
| **How it works** | Two paths into one ledger + tech stack |
| **Demo** | 3 tabs of WhatsApp screens |
| **Report** | PDF preview + **Download** button |
| **Compare · Audience · Roadmap · Pilot · Team** | The rest of the pitch |

| Features | P2P |
|---|---|
| ![Features](docs/screenshots/features.png) | ![P2P](docs/screenshots/p2p.png) |

| How it works | Demo |
|---|---|
| ![How it works](docs/screenshots/how-it-works.png) | ![Demo](docs/screenshots/demo.png) |

### Interactive hero demo
`frontend/website/assets/hero-chat.html` is loaded in an iframe.

| Control | What it does |
|---|---|
| **↻ Replay animation** | Credit from *RAZA M* → **Ask about this** → *"Rider"* → debit → voice, manual and receipt examples |
| **Try manually** | The visitor taps **Ask about this** and types the answer |
| **Voice & receipt examples** | Rs 2,500 + Rs 850 + Rs 3,700 = **Rs 7,050** |

<p align="center"><img src="docs/screenshots/mobile.png" alt="Mobile view" width="280"></p>

### Run and deploy
```bash
cd frontend/website
npx serve .                  # or open index.html directly
```

**Netlify:**
- **Drag and drop:** go to [app.netlify.com/drop](https://app.netlify.com/drop) and drop the `frontend/website` folder.
- **From GitHub:** set the base and publish directory to `frontend/website`, and leave the build command empty.

### Where to edit

| Change | File |
|---|---|
| Text, sections, team | `index.html` |
| Colours, layout, mobile | `style.css` (`:root` variables) |
| Demo tab chats | `script.js` → `DEMOS` |
| Hero phone conversation | `assets/hero-chat.html` → `txs`, `voiceExample`, `manualExample`, `receiptExample` |
| Downloadable report | `assets/Hisaab_Bot_Money_Report_Nov_2026.pdf` |

**Design:** Blue `#4285F4`, Red `#EA4335`, Yellow `#FBBC04`, Green `#34A853`, Navy `#0F1B33` and WhatsApp green `#0B8A5E`, with **Poppins** headings and **Inter** body text (Google Fonts). The logo is a four-colour ring with **H**, followed by **Hisaab.Bot** with a yellow dot. It is the same on the website, the PDF report and the pitch deck.

---

## 📄 Monthly PDF Report and Pitch Deck

![Report section](docs/screenshots/report-section.png)

**Sample report:** `Hisaab_Bot_Money_Report_Nov_2026.pdf`, two pages:
- Rs 95,000 spent, Rs 38,000 received, 27 transactions
- Categories, sources (email, receipt, voice, text), merchants with P2P labels
- Top 5 payments, banks, daily chart, 25% savings target

**Pitch deck:** `Hisaab_Bot_Pitch.pdf` / `.pptx`, 14 slides:
1. Cover
2. Team
3. Problem
4. Why we built it
5. Audience
6. P2P problem
7. Comparison
8. How it works
9. to 11. Demos
12. Future scope
13. Pilot
14. Conclusion

---

## 🔍 What Is Real and What Is Simulated

| Item | Status |
|---|---|
| Backend: WhatsApp, onboarding, manual entry, OCR, voice, questions | ✅ Real code |
| Backend: Gmail auto-detection | ✅ Real code, ⚠️ needs Fix #1 |
| Website layout, navigation, downloads | ✅ Real |
| Website hero chat and demo tabs | 🎭 Scripted samples, **not** connected to the bot |
| Voice and receipt in the website demo | 🎭 Simulated in the browser |
| PDF report | 🎭 Sample data; the backend doesn't generate it yet |
| P2P labels, unknown alerts, savings, reports | 🗺 Shown as the product vision, not built in the backend yet |

---

## 🔒 Security

- **No Gmail password**: only an OAuth refresh token with `gmail.readonly`.
- The bot reads **only** emails from configured bank senders.
- The **WhatsApp `from` number** is the only trusted user ID; AI output is never used as an ID.
- OAuth `state` is a random UUID, **one-time**, and expires in **15 minutes**.
- The **service role key** stays on the server; RLS blocks client access.
- `.env` is git-ignored.

Next steps: encrypt the refresh tokens at rest, and add a `disconnect gmail` command.

---

## 🧯 Troubleshooting

| Symptom | Fix |
|---|---|
| "Something went wrong connecting Gmail" | [Fix #1](#fix-1--add-the-missing-gmail_connected_at-column) |
| Bank name after "add bank" is treated as an expense | [Fix #2](#fix-2--make-add-another-bank-work-after-onboarding) |
| Webhook 403 | `WEBHOOK_VERIFY_TOKEN` mismatch |
| Webhook receives nothing | Not subscribed to `messages`, or the number isn't a test recipient |
| WhatsApp send auth error | The 24h token expired |
| No refresh token from Google | Revoke at myaccount.google.com/permissions and reconnect |
| Bank emails are not detected | The sender email doesn't match the bank's real `From` address |
| Bot sometimes doesn't reply | [Fix #4](#fix-4--validate-the-date-the-ai-returns) |
| Supabase RLS error | `anon` key used instead of `service_role` |
| Website fonts look different | Offline; Google Fonts need internet |

---

## 🎯 Target Audience

| ✅ For | ❌ Not for (for now) |
|---|---|
| University students | People without smartphones or WhatsApp |
| Freelancers with irregular income | Investors and traders |
| Young salaried professionals (18–35) with Gmail bank alerts | Large companies needing full accounting |
| Businesses and shopkeepers | Users who share no alerts and log nothing |

---

## 🧪 Pilot and Success Metrics

30–50 students, freelancers and shopkeepers, for 4 weeks.

| Metric | Target |
|---|---|
| Amount and direction read correctly | **97%+** |
| Capture rate (logged ÷ bank statement) | **70%+** |
| Median time to log one expense | **< 10 s** |
| Active in week 4 | **40%+** |
| Wrong totals | **< 2%** |

---

## 🗺 Roadmap

![Roadmap](docs/screenshots/roadmap.png)

- [x] WhatsApp bot: onboarding, manual entry, OCR, voice, questions
- [x] Gmail auto-detection with duplicate protection *(after Fix #1)*
- [x] Website, interactive demo, pitch deck, sample report
- [ ] Fix #1 – #5
- [ ] **P2P tracking:** `people` table, labels, "Ask about this" button
- [ ] Unknown payee alerts, who-paid-whom and bill-check questions
- [ ] Savings target + weekly report + monthly PDF on WhatsApp
- [ ] Edit / undo
- [ ] Multi-bank ledger, statement import, SMS alerts and wallets
- [ ] Tax estimate (FBR slabs), zakat calculator
- [ ] Connect the website to the live bot, add automated tests

---

## 👥 Team

| | Name | Role |
|---|---|---|
| 🟦 | **Taha Haider Khan** | Team Lead |
| 🟥 | **Abdul Haseeb Qazi** | Team Member |
| 🟨 | **Muhammad Mohib** | Team Member |
| 🟩 | **Muhammad Wajah Khan** | Team Member |
| 🟦 | **Sumeet** | Team Member |
| 🟥 | **Syed Hassan Ahmed** | Team Member |

Built for **DevFest Hackathon 2026** 🇵🇰

<div align="center">

**One WhatsApp chat. Every rupee accounted for.**

</div>
