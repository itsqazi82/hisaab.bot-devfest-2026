const db = require('../services/dbService');
const onboardingHandler = require('../handlers/onboardingHandler');
const manualExpenseHandler = require('../handlers/manualExpenseHandler');
const financeQueryHandler = require('../handlers/financeQueryHandler');
const receiptHandler = require('../handlers/receiptHandler');
const voiceHandler = require('../handlers/voiceHandler');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const { ONBOARDING_STEPS, INTENTS } = require('../config/constants');

const GREETINGS = ['hi', 'hello', 'salam', 'assalam o alaikum', 'start', 'hey'];

/**
 * Main entry point called by the WhatsApp webhook for every incoming
 * message. userId is always trusted from the WhatsApp payload (message.from
 * equivalent) — never from AI output.
 *
 * incoming: { userId, type: 'text', text } or { userId, type: 'image', mediaId }
 *           or { userId, type: 'audio', mediaId }
 */
async function routeIncomingMessage(userId, incoming) {
  const user = await db.getOrCreateUser(userId);

  // Image messages: only handled once onboarding is complete, so we
  // don't accidentally eat a receipt photo mid-onboarding.
  if (incoming.type === 'image') {
    if (!user.onboarding_complete) {
      await sendWhatsAppMessage(userId, 'Pehle onboarding complete karlein, phir receipt bhej sakte hain 🙂');
      return;
    }
    await receiptHandler.handleReceiptImage(userId, incoming.mediaId);
    return;
  }

  // Voice/audio messages: transcribe, then fall through and treat the
  // transcript exactly like a normal typed message (works for both
  // expense-logging and questions).
  if (incoming.type === 'audio') {
    if (!user.onboarding_complete) {
      await sendWhatsAppMessage(userId, 'Pehle onboarding complete karlein, phir voice message bhej sakte hain 🙂');
      return;
    }
    const transcript = await voiceHandler.transcribeVoiceMessage(userId, incoming.mediaId);
    if (!transcript) return; // error already sent to the user
    incoming = { userId, type: 'text', text: transcript };
  }

  const text = incoming.text;
  const normalized = text.trim().toLowerCase();

  // 1. Fresh user, or explicit greeting before onboarding is done.
  if (!user.onboarding_complete && user.onboarding_step === ONBOARDING_STEPS.NEW) {
    if (GREETINGS.includes(normalized)) {
      await onboardingHandler.startOnboarding(userId);
      return;
    }
    await onboardingHandler.startOnboarding(userId);
    return;
  }

  // 2. User is mid-onboarding — keep feeding the flow until it's done.
  if (!user.onboarding_complete) {
    const consumed = await onboardingHandler.continueOnboarding(user, text);
    if (consumed) return;
  }

  // 3. Fully onboarded user — explicit commands first.
  if (normalized === 'add another bank' || normalized === 'add bank') {
    await onboardingHandler.startAddBankFlow(userId);
    return;
  }

  if (normalized === 'connect gmail' || normalized === 'add gmail' || normalized === 'gmail connect') {
    await onboardingHandler.startGmailConnectFlow(userId);
    return;
  }

  if (normalized === 'help') {
    await sendWhatsAppMessage(userId, financeQueryHandler.HELP_MESSAGE);
    return;
  }

  // 4. Ask Groq whether this is a question or a new transaction, and let
  //    the finance query handler answer questions directly.
  const intent = await financeQueryHandler.handleFinanceQuery(userId, text);

  if (intent === INTENTS.ADD_EXPENSE || intent === INTENTS.ADD_INCOME) {
    await manualExpenseHandler.handleManualEntry(userId, text);
    return;
  }

  if (intent === INTENTS.ADD_BANK) {
    await onboardingHandler.startAddBankFlow(userId);
    return;
  }

  if (intent === INTENTS.UNKNOWN) {
    // Fall back to treating it as a possible manual expense/income entry.
    await manualExpenseHandler.handleManualEntry(userId, text);
  }
}

module.exports = { routeIncomingMessage };