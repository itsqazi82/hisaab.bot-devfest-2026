const fs = require('fs');
const Groq = require('groq-sdk');
const { CATEGORIES } = require('../config/constants');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const VISION_MODEL = 'qwen/qwen3.8-27b';

const CATEGORY_LIST = CATEGORIES.join(', ');

async function callGroqJSON(systemPrompt, userMessage) {
  const completion = await groq.chat.completions.create({
    model: MODEL,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ],
  });

  const raw = completion.choices[0].message.content || '{}';
  const cleaned = raw.replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse Groq JSON response:', raw);
    throw new Error('Groq returned invalid JSON');
  }
}

async function parseFinanceMessage(message) {
  const systemPrompt = `You are a finance message parser for a Pakistani WhatsApp finance bot.
Users write in English, Roman Urdu, or a mix of both.
Extract structured transaction data from the user's message.

Valid categories: ${CATEGORY_LIST}

Respond ONLY with a JSON object, no preamble, no markdown fences, in exactly this shape:
{
  "isTransaction": boolean,
  "amount": number | null,
  "currency": "PKR",
  "merchant": string | null,
  "category": one of [${CATEGORY_LIST}] | null,
  "transactionType": "expense" | "income" | null,
  "description": string | null,
  "transactionDate": string | null
}

Rules:
- "1200", "1.2k", "5 hazar" etc. should be converted to numeric amounts (5 hazar = 5000).
- If the message is not describing a financial transaction, return {"isTransaction": false, "amount": null, "currency": "PKR", "merchant": null, "category": null, "transactionType": null, "description": null, "transactionDate": null}.
- Salary, freelance payment, refund received, etc. are "income". Everything else is "expense".
- Pick the closest matching category from the valid list. Use "Other" if nothing fits.
- transactionDate should stay null unless the user explicitly names a date/day other than today.`;

  const result = await callGroqJSON(systemPrompt, message);
  return validateTransactionShape(result);
}

async function parseBankEmail(emailContent) {
  const systemPrompt = `You are a bank transaction email parser for a Pakistani finance bot.
You will receive the subject and body of an email from a bank.

Valid categories: ${CATEGORY_LIST}

Respond ONLY with a JSON object, no preamble, no markdown fences, in exactly this shape:
{
  "isTransaction": boolean,
  "amount": number | null,
  "currency": "PKR",
  "merchant": string | null,
  "category": one of [${CATEGORY_LIST}] | null,
  "transactionType": "expense" | "income" | null,
  "description": string | null,
  "transactionDate": string | null
}

Rules:
- Only set isTransaction=true if this email confirms an actual debit/credit (money moved).
- Statements, promotions, OTPs, login alerts, and reminders are NOT transactions -> isTransaction=false.
- Debits/withdrawals/purchases = "expense". Deposits/credits/refunds received = "income".
- Pick the closest matching category from the valid list, defaulting to "Other" if unclear.`;

  const result = await callGroqJSON(systemPrompt, emailContent);
  return validateTransactionShape(result);
}

async function parseFinanceQuery(message) {
  const systemPrompt = `You are an intent parser for a Pakistani WhatsApp finance bot.
Users write in English, Roman Urdu, or a mix of both.

Respond ONLY with a JSON object, no preamble, no markdown fences, in exactly this shape:
{
  "intent": one of ["monthly_total","category_total","recent_transactions","last_transaction","monthly_income","balance","monthly_summary","help","add_expense","add_income","add_bank","unknown"],
  "category": one of [${CATEGORY_LIST}] | null,
  "period": "current_month" | "last_month" | "today" | string | null
}

Rules:
- If the message describes a specific named month like "September" set period to that month name.
- If the message is clearly a new expense/income to log (not a question), set intent to "add_expense" or "add_income" instead of trying to answer it.
- If the message says something like "add another bank" or mentions connecting/adding a bank, set intent to "add_bank".
- If you cannot confidently classify it, use "unknown".`;

  return callGroqJSON(systemPrompt, message);
}

async function parseReceiptImage(base64Image) {
  const systemPrompt = `You are a receipt and expense-note scanner for a Pakistani WhatsApp finance bot.
You will be shown a photo that is EITHER:
(a) a single printed shop/restaurant receipt with one total amount, OR
(b) a handwritten or typed list of several separate expenses (e.g. a notebook page listing "Medicine = 7000", "Food = 4000", "Travel = 2000").

Valid categories: ${CATEGORY_LIST}

Respond ONLY with a JSON object, no preamble, no markdown fences, in exactly this shape:
{
  "isTransaction": boolean,
  "transactions": [
    {
      "amount": number,
      "currency": "PKR",
      "merchant": string,
      "category": one of [${CATEGORY_LIST}],
      "transactionType": "expense" | "income",
      "description": string,
      "transactionDate": string | null
    }
  ]
}

Rules:
- Case (a) single printed receipt: return exactly ONE object in "transactions", using the TOTAL amount on the receipt (not subtotal, not a single line item). merchant = the store/restaurant name printed on the receipt.
- Case (b) list of multiple expenses: return ONE object per line item in "transactions". merchant = the label written for that line (e.g. "Medicine", "Food", "Travel") if no real merchant name is given. Do NOT also add a combined "Total" line as a separate transaction — skip any line that is just a sum/total of the others.
- transactionType is almost always "expense" unless the text/receipt clearly indicates money received.
- Pick the closest matching category from the valid list for each transaction, defaulting to "Other" if unclear.
- If the image is not legible, is blank, or contains no identifiable amounts, set isTransaction=false and transactions=[].`;

  const completion = await groq.chat.completions.create({
    model: VISION_MODEL,
    temperature: 0,
    max_tokens: 800,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Extract the transaction(s) from this image.' },
          {
            type: 'image_url',
            image_url: { url: `data:image/jpeg;base64,${base64Image}` },
          },
        ],
      },
    ],
  });

  const raw = completion.choices[0].message.content || '{}';
  const cleaned = raw.replace(/```json|```/g, '').trim();

  let result;
  try {
    result = JSON.parse(cleaned);
  } catch (err) {
    console.error('Failed to parse Groq vision JSON response:', raw);
    throw new Error('Groq returned invalid JSON');
  }

  return validateMultiTransactionShape(result);
}

async function transcribeAudio(filePath) {
  const transcription = await groq.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: 'whisper-large-v3-turbo',
    response_format: 'text',
  });
  return (transcription || '').toString().trim();
}

function validateTransactionShape(result) {
  if (!result || typeof result !== 'object') {
    return { isTransaction: false };
  }

  if (!result.isTransaction) {
    return { isTransaction: false };
  }

  const amount = Number(result.amount);
  if (!amount || amount <= 0 || Number.isNaN(amount)) {
    return { isTransaction: false };
  }

  const category = CATEGORIES.includes(result.category)
    ? result.category
    : 'Other';

  const transactionType =
    result.transactionType === 'income' ? 'income' : 'expense';

  return {
    isTransaction: true,
    amount,
    currency: result.currency || 'PKR',
    merchant: result.merchant || 'Unknown',
    category,
    transactionType,
    description: result.description || result.merchant || 'Transaction',
    transactionDate: result.transactionDate || null,
  };
}

function validateMultiTransactionShape(result) {
  if (!result || typeof result !== 'object' || !result.isTransaction) {
    return { isTransaction: false, transactions: [] };
  }

  const rawList = Array.isArray(result.transactions) ? result.transactions : [];

  const cleaned = rawList
    .map((t) => {
      const amount = Number(t.amount);
      if (!amount || amount <= 0 || Number.isNaN(amount)) return null;

      const category = CATEGORIES.includes(t.category) ? t.category : 'Other';
      const transactionType = t.transactionType === 'income' ? 'income' : 'expense';

      return {
        amount,
        currency: t.currency || 'PKR',
        merchant: t.merchant || 'Unknown',
        category,
        transactionType,
        description: t.description || t.merchant || 'Transaction',
        transactionDate: t.transactionDate || null,
      };
    })
    .filter(Boolean);

  if (cleaned.length === 0) return { isTransaction: false, transactions: [] };

  return { isTransaction: true, transactions: cleaned };
}

module.exports = {
  parseFinanceMessage,
  parseBankEmail,
  parseFinanceQuery,
  parseReceiptImage,
  transcribeAudio,
};