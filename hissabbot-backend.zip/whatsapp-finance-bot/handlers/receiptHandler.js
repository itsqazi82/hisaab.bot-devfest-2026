const db = require('../services/dbService');
const groqService = require('../services/groqService');
const {
  sendWhatsAppMessage,
  getMediaUrl,
  downloadMediaAsBase64,
} = require('../services/whatsappService');
const { formatPKR, categoryEmoji } = require('../utils/helpers');

const CANNOT_READ_RECEIPT = `⚠️ Ye image clearly samajh nahi aayi.

Ya to ek saaf receipt bhejein (total amount dikhna chahiye), ya expenses ki list likh ke uski photo bhejein (jaise "Food = 4000").`;

/**
 * Downloads a WhatsApp image message, reads it as either a single receipt
 * or a list of multiple expenses using Groq's vision model, saves each
 * transaction found, and replies with a summary.
 */
async function handleReceiptImage(userId, mediaId) {
  let parsed;
  try {
    const mediaUrl = await getMediaUrl(mediaId);
    const base64Image = await downloadMediaAsBase64(mediaUrl);
    parsed = await groqService.parseReceiptImage(base64Image);
  } catch (err) {
    console.error('Receipt OCR error:', err.message);
    await sendWhatsAppMessage(userId, CANNOT_READ_RECEIPT);
    return;
  }

  if (!parsed.isTransaction || parsed.transactions.length === 0) {
    await sendWhatsAppMessage(userId, CANNOT_READ_RECEIPT);
    return;
  }

  const saved = [];
  for (const txn of parsed.transactions) {
    const row = await db.createExpense({
      userId,
      amount: txn.amount,
      currency: txn.currency,
      merchant: txn.merchant,
      category: txn.category,
      transactionType: txn.transactionType,
      description: txn.description,
      source: 'receipt_ocr',
      transactionDate: txn.transactionDate || undefined,
      bankEmailId: null,
    });
    saved.push(row);
  }

  if (saved.length === 1) {
    const s = saved[0];
    await sendWhatsAppMessage(
      userId,
      `📸 Receipt se expense add ho gaya!

💸 ${formatPKR(s.amount)}
🏪 ${s.merchant}
${categoryEmoji(s.category)} ${s.category}`
    );
    return;
  }

  const lines = saved
    .map((s) => `${categoryEmoji(s.category)} ${s.merchant} — ${formatPKR(s.amount)}`)
    .join('\n');
  const total = saved.reduce((sum, s) => sum + Number(s.amount), 0);

  await sendWhatsAppMessage(
    userId,
    `📸 ${saved.length} expenses add ho gaye!

${lines}

💰 Total: ${formatPKR(total)}`
  );
}

module.exports = { handleReceiptImage };