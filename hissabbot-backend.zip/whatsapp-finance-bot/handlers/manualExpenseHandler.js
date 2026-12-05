const db = require('../services/dbService');
const groqService = require('../services/groqService');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const { formatPKR, categoryEmoji } = require('../utils/helpers');

const CANNOT_UNDERSTAND_MESSAGE = `⚠️ Mujhe ye expense samajhne mein problem hui.

Example:
KFC 1200`;

/**
 * Parses a free-text WhatsApp message with Groq, validates it, saves it as
 * an expense/income, and replies with a confirmation.
 */
async function handleManualEntry(userId, text) {
  let parsed;
  try {
    parsed = await groqService.parseFinanceMessage(text);
  } catch (err) {
    console.error('Groq parseFinanceMessage error:', err.message);
    await sendWhatsAppMessage(userId, CANNOT_UNDERSTAND_MESSAGE);
    return;
  }

  if (!parsed.isTransaction) {
    await sendWhatsAppMessage(userId, CANNOT_UNDERSTAND_MESSAGE);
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
    source: 'manual',
    transactionDate: parsed.transactionDate || undefined,
    bankEmailId: null,
  });

  if (parsed.transactionType === 'income') {
    await sendWhatsAppMessage(
      userId,
      `✅ Income added!

💰 ${formatPKR(saved.amount)}
🏷 ${saved.merchant}
📂 ${saved.category}`
    );
  } else {
    await sendWhatsAppMessage(
      userId,
      `✅ Expense added!

💸 ${formatPKR(saved.amount)}
🏪 ${saved.merchant}
${categoryEmoji(saved.category)} ${saved.category}`
    );
  }
}

module.exports = { handleManualEntry };
