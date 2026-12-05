const db = require('../services/dbService');
const gmailService = require('../services/gmailService');
const groqService = require('../services/groqService');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const { formatPKR, categoryEmoji } = require('../utils/helpers');

/**
 * Polls Gmail for every connected user, processes any new bank emails
 * into expenses, and sends WhatsApp alerts. Meant to be called from the
 * scheduled cron job (every few minutes) — this is "near-real-time",
 * not instant push.
 */
async function processAllUsers() {
  const users = await db.getAllGmailConnectedUsers();

  for (const user of users) {
    try {
      await processUserBankEmails(user);
    } catch (err) {
      console.error(`Bank email processing failed for ${user.whatsapp_id}:`, err.message);
    }
  }
}

async function processUserBankEmails(user) {
  const bankSenders = user.bank_senders || [];
  if (bankSenders.length === 0) return;
  if (!user.gmail_refresh_token) return;

  const afterTimestamp = user.gmail_connected_at || new Date().toISOString();

  const messages = await gmailService.listBankMessages(
    user.gmail_refresh_token,
    bankSenders,
    afterTimestamp
  );

  for (const msg of messages) {
    const alreadyProcessed = await db.isEmailProcessed(msg.id);
    if (alreadyProcessed) continue; // duplicate protection

    await processSingleEmail(user, msg.id);
  }
}

async function processSingleEmail(user, messageId) {
  const userId = user.whatsapp_id;

  const { subject, body } = await gmailService.getMessageContent(
    user.gmail_refresh_token,
    messageId
  );

  const emailContent = `Subject: ${subject}\n\n${body}`;

  let parsed;
  try {
    parsed = await groqService.parseBankEmail(emailContent);
  } catch (err) {
    console.error('Groq parseBankEmail error:', err.message);
    return;
  }

  if (!parsed.isTransaction) {
    // Not a transaction (statement, promo, etc) — mark processed so we
    // don't keep re-checking it, but don't create an expense.
    await db.markEmailProcessed(messageId, userId);
    return;
  }

  const saved = await db.createExpense({
    userId,
    amount: parsed.amount,
    currency: parsed.currency,
    merchant: parsed.merchant,
    category: parsed.category,
    transactionType: parsed.transactionType,
    description: parsed.description,
    source: 'bank_email',
    bankEmailId: messageId,
  });

  await db.markEmailProcessed(messageId, userId);

  const typeLabel = parsed.transactionType === 'income' ? 'Income' : 'Expense';
  await sendWhatsAppMessage(
    userId,
    `🏦 New Transaction Alert

💸 ${formatPKR(saved.amount)}
🏪 ${saved.merchant}
${categoryEmoji(saved.category)} ${saved.category}
💳 ${typeLabel}

✅ Automatically recorded.`
  );
}

module.exports = { processAllUsers, processUserBankEmails };
