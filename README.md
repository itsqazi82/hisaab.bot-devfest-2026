<div align="center">

# 🟦🟥🟨🟩 Hisaab.Bot

### Aap ka paisa, aap ki zubaan mein.

**A WhatsApp personal finance assistant for Pakistan with auto-detection of transactions and Person-to-Person (P2P) tracking.**

[![DevFest Hackathon 2026](https://img.shields.io/badge/DevFest-Hackathon%202026-4285F4?style=for-the-badge)](#)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-Cloud%20API-25D366?style=for-the-badge&logo=whatsapp&logoColor=white)](#)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](#)
[![Groq](https://img.shields.io/badge/Groq-LLM%20%7C%20Vision%20%7C%20Whisper-EA4335?style=for-the-badge)](#)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](#)
[![Netlify](https://img.shields.io/badge/Website-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](#)

[🌐 Live Website](https://YOUR-SITE.netlify.app) · [📄 Sample Report (PDF)](website/assets/Hisaab_Bot_Money_Report_Nov_2026.pdf) · [🎬 Demo](#-demo) · [🛠 Setup](#-getting-started)

</div>

---

## 📌 Table of Contents

- [The Problem](#-the-problem)
- [Our Solution](#-our-solution)
- [Core Features](#-core-features)
- [Why not ChatGPT or a Bank App?](#-why-not-chatgpt-or-a-bank-app)
- [Demo](#-demo)
- [How It Works](#-how-it-works)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Database Schema](#-database-schema)
- [Bot Commands](#-bot-commands)
- [Website (Landing Page)](#-website-landing-page)
- [Monthly PDF Report](#-monthly-pdf-report)
- [Target Audience](#-target-audience)
- [Pilot and Success Metrics](#-pilot-and-success-metrics)
- [Known Limitations](#-known-limitations)
- [Roadmap](#-roadmap)
- [Privacy and Security](#-privacy-and-security)
- [Team](#-team)
- [License](#-license)

---

## ❓ The Problem

> **"Mera paisa kahan gaya?"** Nobody in Pakistan has one place that answers this.

Money moves through **banks, wallets, receipts and cash**, but the record is scattered across emails, SMS, paper slips and memory.

| Source | What happens today |
|---|---|
| 🏦 **Bank account** | Alerts arrive by email or SMS and are never added up |
| 📱 **Wallets** | Each app shows only its own history |
| 🧾 **Receipts** | Paper slips end up in a pocket or the bin |
| 💵 **Cash** | Chai, rickshaw, lunch: no record at all |

**The hidden problem: Person → Person.** Even when a transfer is recorded, the bank app only shows a raw name or number like `IBFT CR 0300-xxxx567 RAZA M`. It never tells you whether that Rs 1,200 came from a **rider**, a **friend** or a **customer**.

- **99.1M** branchless-banking app users in Pakistan (FY26)
- **30.4M** bank mobile-app users (FY26)

<sub>Source: State Bank of Pakistan, Annual Payment Systems Review FY26. One person can use more than one app.</sub>

---

## 💡 Our Solution

**Hisaab.Bot** is a finance assistant that lives inside **WhatsApp**: no new app to install and no new habit to form.

- Send a message in **Roman Urdu**, a **voice note** or a **receipt photo**, and it becomes a clean ledger entry.
- **Bank alerts are detected automatically** from Gmail every 5 minutes, so you type nothing.
- Every transaction is linked to a **person or business** (Rider, Dost, Customer, Family, Bill), so you always know **who paid whom**.
- **Unknown payees are flagged** right away.
- A **25% savings target** and a **weekly report** turn records into action.

> **Design rule:** AI only *reads and understands* messages. Every total, balance and savings figure is calculated from the **database**, so numbers are exact and never guessed.

---

## ✨ Core Features

### ⚡ 1. Auto-detection of Transactions
- Checks the connected Gmail inbox **every 5 minutes** (`node-cron`)
- Picks up only **bank alert emails** from known bank senders, and only new mail
- Extracts **amount, debit/credit, date, bank and the other party's name**
- Saves each alert once (duplicate-safe by email message ID)
- Uses Google OAuth with **read-only** access, and never stores passwords

### ⇄ 2. Person-to-Person (P2P) Tracking
- Reads the sender or receiver name on every alert
- For a new name it asks **once**: *Rider, Dost, Customer, Family, Bill, Shop…*
- Remembers the label and **recognises the person automatically** next time
- Answers questions such as:
  - *"Kis ne paise bheje?"* (who sent me money)
  - *"Maine kis kis ko bheje?"* (whom did I pay)
  - *"Water bill diya?"* answered with the date, amount and bank

### ⚠️ 3. Unknown Payee Alerts
A first-time payee, a late-night debit or an unusually large amount triggers an immediate question, with advice to contact the bank if the user doesn't recognise it.

### 💬 4. Text, Voice or Photo

| Input | Example | Processed by |
|---|---|---|
| Text | `Aaj lunch pe 850 lagay` | Groq LLM |
| Voice note | *"Petrol teen hazaar ka dalwaya"* | Groq Whisper, then LLM |
| Receipt photo | Imtiaz grocery slip | Groq Vision (OCR) |

### 🎯 5. Savings Target (25% Rule)
For every **Rs 10,000 spent**, set aside **Rs 2,500**. The user can change the percentage in one message: `percentage 20% kar do`.

### 📊 6. Weekly and Monthly Reports
- A short **Sunday summary** on WhatsApp
- A two-page **monthly PDF report** ([see sample](#-monthly-pdf-report))

---

## 🤖 Why not ChatGPT or a Bank App?

| Question | General AI chatbot | Bank mobile app | **Hisaab.Bot** |
|---|---|---|---|
| Who paid me: rider, friend or customer? | ❌ No access to your bank | ❌ Only a raw name or number | ✅ Labels each person once and remembers |
| Was the water bill paid, and by whom? | ❌ Cannot know | ❌ Only inside that one account | ✅ *"Haan, 3 Dec ko aap ne Meezan se diya"* |
| Is this transaction unknown? | ❌ No history to compare | ❌ Does not flag new payees | ✅ Flags first-time payees and asks |
| Bank, wallet, cash and receipts in one place | ❌ Only what you paste | ❌ Its own account only | ✅ One ledger with every source |
| Logs spending without being asked | ❌ Waits for you | ❌ No cash logging | ✅ Auto-detects bank alerts every 5 min |
| Exact totals by person or category | ❌ Can miscount long lists | ❌ Limited filters | ✅ Totals from a database query |

---

## 🎬 Demo

### Example conversations

**Auto-detection and P2P**
```
🏦 Bank alert detected (Meezan)
   Credit Rs 1,200 from "RAZA M".        [💬 Ask about this]

👤 What type of transaction is this?
🤖 Ye Rs 1,200 ki incoming payment hai, Meezan Bank mein receive hui hai.
   RAZA M ka naam abhi unknown hai. Ye kis cheez ki payment hai?
👤 Rider
🤖 ✅ Raza M ab [Rider] hai. Agli dafa khud pehchan lunga.
```

**Voice expense**
```
👤 🎙 (voice note, 0:05)
🤖 Voice note samajh aa gaya: "Aaj petrol ke liye 2500 rupay cash diye hain."
🤖 ✅ Expense added · Transport · Fuel · Cash · Rs 2,500
```

**Receipt OCR**
```
👤 📷 [Imtiaz receipt]  "Ye grocery ka bill bhi add kar do."
🤖 🧾 Bill scan ho raha hai…
🤖 ✅ Receipt scanned & expense added
   Merchant: Imtiaz · Category: Groceries · Date: 05 Dec 2026
   Milk Rs 580 · Rice Rs 1,450 · Eggs Rs 420 · Cooking oil Rs 1,250
   Total: Rs 3,700
```

**Questions**
```
👤 Food pe kitna kharch hua?
🤖 Food: Rs 12,450 (23 entries) · Pichle mahine se 8% kam 👏

👤 Savings plan batao
🤖 Is mahine kharcha: Rs 40,000
   Rule: har Rs 10,000 par Rs 2,500 bachat (25%) → Target: Rs 10,000
```

### Screenshots

> Add your screenshots in `docs/screenshots/` and update the paths below.

| Website hero | P2P tracking | Monthly report |
|---|---|---|
| ![Hero](docs/screenshots/hero.png) | ![P2P](docs/screenshots/p2p.png) | ![Report](docs/screenshots/report.png) |

---

## ⚙️ How It Works

Two paths feed **one ledger**.

```mermaid
flowchart LR
    subgraph P1["Path 1 · User sends a message"]
        A[WhatsApp<br/>text / voice / photo] --> B[WhatsApp Cloud API<br/>webhook → Express]
        B --> C{Message type}
        C -->|text| D[Groq LLM]
        C -->|audio| E[Groq Whisper] --> D
        C -->|image| F[Groq Vision OCR] --> D
    end

    subgraph P2["Path 2 · Auto-detection every 5 min"]
        G[node-cron] --> H[Gmail API<br/>OAuth read-only]
        H --> I[Bank sender filter<br/>new mail only]
        I --> J[Groq LLM<br/>amount, type, party]
    end

    D --> K[(Supabase<br/>Postgres ledger)]
    J --> L{Known person?}
    L -->|yes| K
    L -->|no| M[Ask user once:<br/>Rider / Dost / Customer…] --> K
    K --> N[Totals, savings, reports<br/>from SQL queries]
    N --> O[Reply on WhatsApp]
```

### Step by step

1. **Receive.** The WhatsApp Cloud API sends every incoming message to the Express webhook.
2. **Understand.** Groq turns text, voice (Whisper) or a photo (Vision) into structured JSON: `amount`, `direction`, `category`, `merchant/party`, `payment_method`.
3. **Detect.** In the background, a cron job reads new bank alert emails through the Gmail API and extracts the same JSON.
4. **Match people (P2P).** The party name is normalised and matched against the user's `people` table. A known person is saved directly; a new one is asked about once.
5. **Store.** Every entry goes to Supabase with its **source** (`text`, `voice`, `receipt`, `bank_email`).
6. **Answer.** Questions are answered with **SQL queries**, never with AI arithmetic.
7. **Confirm.** The bot confirms every entry, so a wrong reading is fixed in one reply (`edit 900`, `undo`).

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Messaging | WhatsApp Cloud API (Meta) |
| Backend | Node.js, Express |
| AI: text | Groq LLM |
| AI: voice | Groq Whisper |
| AI: receipts | Groq Vision (OCR) |
| Database | Supabase (PostgreSQL) |
| Email detection | Gmail API with Google OAuth 2.0 (read-only) |
| Scheduler | node-cron (every 5 minutes) |
| Website | HTML, CSS, JavaScript, hosted on Netlify |
| Reports | HTML to PDF |

---

## 📁 Project Structure

> This is the recommended layout. Adjust the names to match your repository.

```
hisaab-bot/
├── bot/                          # WhatsApp bot (Node.js backend)
│   ├── src/
│   │   ├── index.js              # Express server + WhatsApp webhook
│   │   ├── whatsapp/             # send / receive helpers, templates
│   │   ├── ai/                   # Groq LLM, Whisper and Vision calls + prompts
│   │   ├── gmail/                # OAuth flow + 5-minute polling job
│   │   ├── p2p/                  # name normalisation, matching, labels
│   │   ├── ledger/               # Supabase queries, totals, savings
│   │   └── reports/              # weekly summary + monthly PDF
│   ├── supabase/
│   │   └── schema.sql            # tables and indexes
│   ├── .env.example
│   └── package.json
│
├── website/                      # Landing page (deployed on Netlify)
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── netlify.toml
│   └── assets/
│       ├── hero-chat.html        # interactive WhatsApp demo in the hero
│       ├── Hisaab_Bot_Money_Report_Nov_2026.pdf
│       ├── report-page-1.jpg
│       └── report-page-2.jpg
│
├── docs/
│   ├── pitch/                    # pitch deck (PDF + PPTX)
│   └── screenshots/
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+** and npm
- A **Meta Developer** account with a WhatsApp Business app (Cloud API)
- A **Groq** API key
- A **Supabase** project
- A **Google Cloud** project with the Gmail API enabled and an OAuth client
- **ngrok** (or any HTTPS tunnel) for local webhook testing

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/hisaab-bot.git
cd hisaab-bot/bot
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
# then fill in the values (see the table below)
```

### 3. Create the database

Open the Supabase **SQL Editor** and run `supabase/schema.sql` (see [Database Schema](#-database-schema)).

### 4. Run the bot

```bash
npm run dev        # development (auto-reload)
# or
npm start          # production
```

### 5. Connect the WhatsApp webhook

```bash
ngrok http 3000
```

In **Meta Developer → WhatsApp → Configuration**:
- **Callback URL:** `https://YOUR-NGROK-URL/webhook`
- **Verify token:** the same value as `WHATSAPP_VERIFY_TOKEN`
- Subscribe to the **messages** field

### 6. Connect Gmail (auto-detection)

1. In Google Cloud Console, enable the **Gmail API**.
2. Create an **OAuth client ID** (Web application) and add `GOOGLE_REDIRECT_URI` as an authorised redirect URI.
3. Add your pilot users as **test users** on the OAuth consent screen.
4. Send `connect gmail` to the bot and open the link it replies with.

---

## 🔐 Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default `3000`) |
| `WHATSAPP_TOKEN` | Permanent access token from Meta |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID of the WhatsApp Business number |
| `WHATSAPP_VERIFY_TOKEN` | Any secret string, used to verify the webhook |
| `GROQ_API_KEY` | Groq API key (LLM, Whisper, Vision) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server side only, never expose it) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | e.g. `https://YOUR-DOMAIN/oauth/google/callback` |
| `GMAIL_POLL_CRON` | Cron schedule (default `*/5 * * * *`) |
| `BANK_SENDERS` | Comma-separated bank alert sender addresses to read |

`.env.example`
```env
PORT=3000
WHATSAPP_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
GROQ_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
GMAIL_POLL_CRON=*/5 * * * *
BANK_SENDERS=
```

> ⚠️ Never commit `.env`. It is listed in `.gitignore`.

---

## 🗄 Database Schema

```sql
-- users: one row per WhatsApp number
create table users (
  id            uuid primary key default gen_random_uuid(),
  wa_number     text unique not null,
  name          text,
  savings_pct   int  default 25,
  created_at    timestamptz default now()
);

-- people: P2P memory (who is who)
create table people (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references users(id) on delete cascade,
  raw_name      text not null,          -- e.g. 'RAZA M'
  display_name  text,                   -- e.g. 'Raza'
  label         text,                   -- Rider | Dost | Customer | Family | Bill | Shop | Employer
  created_at    timestamptz default now(),
  unique (user_id, raw_name)
);

-- transactions: the ledger
create table transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references users(id) on delete cascade,
  direction     text check (direction in ('in','out','save')),
  amount        numeric(12,2) not null,
  category      text,
  note          text,
  person_id     uuid references people(id),
  is_unknown    boolean default false,
  payment       text,                   -- Cash | Card | Bank | Wallet
  bank          text,
  source        text check (source in ('text','voice','receipt','bank_email')),
  source_ref    text,                   -- Gmail message ID, used to avoid duplicates
  occurred_at   timestamptz not null default now(),
  created_at    timestamptz default now(),
  unique (user_id, source_ref)
);

-- gmail_tokens: OAuth tokens per user
create table gmail_tokens (
  user_id       uuid primary key references users(id) on delete cascade,
  refresh_token text not null,
  last_checked  timestamptz
);

create index on transactions (user_id, occurred_at desc);
create index on transactions (user_id, category);
```

---

## 💬 Bot Commands

The bot understands natural Roman Urdu. These are examples, not fixed commands.

| You send | What happens |
|---|---|
| `lunch pe 850 lagay` | Saves an expense: Food, Cash, Rs 850 |
| `petrol 3 hazaar`, `do sau rickshaw` | Understands *hazaar*, *sau*, *k* and *lakh* |
| `Ali ko 2000 bheje` | Money sent to a person |
| `Usman ne 1500 diye` | Money received from a person (new names are asked once) |
| `salary 150000 mili` | Income |
| `2000 bachat kiye` | Adds to savings |
| 🎙 voice note | Transcribed, then saved |
| 📷 receipt photo | OCR reads the merchant, items and total |
| `Food pe kitna?` | Category total for this month |
| `is mahine total kitna?` | Month summary |
| `kis kis ko paise bheje?` | Money out, grouped by person |
| `kis ne paise bheje?` | Money in, grouped by person |
| `water bill diya?` | Checks whether a bill was paid, when and from which bank |
| `unknown transactions` | Lists flagged payees |
| `savings plan batao` | Shows the 25% target and progress |
| `percentage 20% kar do` | Changes the savings rule |
| `weekly report` / `report` | 7-day summary / monthly PDF |
| `edit 900` · `undo` | Fix or remove the last entry |
| `connect gmail` | Starts Google sign-in for auto-detection |
| `help` | Menu |

---

## 🌐 Website (Landing Page)

The `website/` folder is a static landing page that explains the whole project: problem, features, P2P, how it works, demo, comparison, audience, roadmap, pilot and team.

- **Interactive hero:** a WhatsApp-style phone (`assets/hero-chat.html`) with **Replay animation**, **Try manually** and **Voice & receipt examples**
- **Downloadable sample report** (PDF)
- Responsive on desktop, tablet and mobile
- No build step

### Deploy on Netlify

**Option A: drag and drop**
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
2. Drag the `website` folder onto the page
3. Rename the site under *Site settings → Change site name*

**Option B: from GitHub**
1. *Add new site → Import from Git* and pick this repo
2. **Base directory:** `website` · **Build command:** *(empty)* · **Publish directory:** `website`
3. Deploy

### Run locally

```bash
cd website
npx serve .      # or simply open index.html in a browser
```

---

## 📄 Monthly PDF Report

Send **`report`** on WhatsApp to get a two-page money report built from your ledger.

**What's inside**
1. Money spent, received, net and number of transactions
2. Where the money went, by category (donut + bars)
3. How each transaction was added: auto-detected email, receipt, voice or text
4. Merchants and senders with **P2P labels**
5. Top 5 payments, banks, daily spending chart, and the 25% savings target

📥 [Download the sample report (November 2026)](website/assets/Hisaab_Bot_Money_Report_Nov_2026.pdf)

---

## 🎯 Target Audience

| ✅ For | ❌ Not for (for now) |
|---|---|
| University students with a monthly allowance | People without smartphones or WhatsApp |
| Freelancers with irregular income | Investors and traders wanting portfolio advice |
| Young salaried professionals (18–35) with Gmail bank alerts | Large companies needing full accounting, payroll and audits |
| **Businesses and shopkeepers** receiving payments from customers, riders and suppliers | Users who share no bank alert and never log cash |
| Urban users comfortable with WhatsApp and Roman Urdu | |

---

## 🧪 Pilot and Success Metrics

**Pilot:** 30–50 students, freelancers and small shopkeepers, for 4 weeks.
**Weakest assumption, tested first:** will people connect Gmail and keep logging the rest?

| Metric | Target |
|---|---|
| Amount and direction read correctly | **97%+** |
| Capture rate (logged ÷ bank statement) | **70%+** |
| Median time to log one typed expense | **< 10 s** |
| Users still active in week 4 | **40%+** |
| Wrong totals in answers | **< 2%** |

---

## ⚠️ Known Limitations

We are open about these, and each one is on the roadmap.

- **SMS alerts:** many Pakistani banks and wallets send alerts by **SMS, not email**. These are not auto-detected yet.
- **Gmail verification:** reading Gmail uses a restricted Google scope. Beyond test users, public launch needs Google's app verification and security assessment.
- **Cash still needs a message:** cash spending is logged by text, voice or photo, which is easier than before but not automatic.
- **AI provider privacy:** message text is sent to Groq for extraction. A self-hosted model is planned.
- **WhatsApp costs:** business-initiated template messages have a per-message cost at scale.
- **Bank email formats** can change; failed parses are reviewed weekly.

---

## 🗺 Roadmap

- [x] **Phase 1 · Pilot:** WhatsApp logging (text, voice, photo), Gmail auto-detection, P2P tracking, unknown-payee alerts, 25% savings target
- [ ] **Phase 2 · Multi-bank ledger:** several banks and wallets in one ledger, import old statements and merge with past data (no duplicates), SMS alert reading
- [ ] **Phase 3 · Reports and tax:** monthly and yearly PDF statements on WhatsApp, income tax estimate on current FBR slabs, tax-season summary, zakat calculator
- [ ] **Phase 4 · Business and open banking:** shopkeeper mode (customer and supplier ledger), direct bank data once SBP Open Banking rules are in force, self-hosted AI model

---

## 🔒 Privacy and Security

- **No passwords stored.** Gmail access uses Google OAuth with **read-only** scope.
- **Only bank emails are read**, filtered by known sender addresses.
- **Tokens and keys** stay on the server and are never sent to the client.
- **Every entry is traceable** to its source (`text`, `voice`, `receipt`, `bank_email`).
- **Users can disconnect Gmail** and delete their data at any time.
- Hisaab.Bot gives **estimates and reminders, not financial or tax advice**.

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

---

## 📜 License

This project is released under the **MIT License**. See [`LICENSE`](LICENSE) for details.

---

<div align="center">

**One WhatsApp chat. Every rupee accounted for.**

⭐ If you like this project, give it a star!

</div>
