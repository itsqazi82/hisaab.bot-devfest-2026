const db = require('../services/dbService');
const gmailService = require('../services/gmailService');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const { ONBOARDING_STEPS } = require('../config/constants');

const SKIP_WORDS = ['skip', 'no', 'nahi', 'nahin', 'baad mein', 'later'];

const WELCOME_MESSAGE = `👋 Welcome to AI Finance Assistant!

Main aapke expenses aur bank transactions automatically manage kar sakta hoon.

Let's set up your account.`;

async function stepAskGmail(userId) {
  const state = await db.createOAuthState(userId);
  const authUrl = gmailService.getAuthUrl(state);

  const message = `📧 Step 1/2

Pehle apna Gmail securely connect karein (optional — "skip" likh kar bhi aage badh sakte hain).

Aapko Gmail password mujhe nahi dena hoga.

Google OAuth ke through secure login hoga.

Connect Gmail:
${authUrl}`;

  await sendWhatsAppMessage(userId, message);
}

async function stepAskBankName(userId) {
  await sendWhatsAppMessage(
    userId,
    `🏦 Step 2/2

Aap kis bank ko track karna chahte hain?`
  );
}

async function stepAskBankSender(userId) {
  await sendWhatsAppMessage(
    userId,
    `📩 Bank transaction emails kis sender email se aati hain?

Example:
no-reply@meezanbank.com`
  );
}

async function sendSetupComplete(userId) {
  await sendWhatsAppMessage(
    userId,
    `🎉 Setup complete!

Aap WhatsApp par:

💸 Expense add kar sakte hain
📊 Spending pooch sakte hain
🏦 Bank transactions automatically track kar sakte hain

Examples:

'Aaj KFC pe 1200 kharch hue'
'Is month total expense?'
'Food pe kitna kharch hua?'
'Recent expenses dikhao'`
  );
}

/**
 * Entry point: starts onboarding for a brand-new user, triggered by "Hi".
 */
async function startOnboarding(userId) {
  await sendWhatsAppMessage(userId, WELCOME_MESSAGE);
  await stepAskGmail(userId);
  await db.updateUser(userId, {
    onboarding_step: ONBOARDING_STEPS.AWAITING_GMAIL,
  });
}

/**
 * Called by the Gmail OAuth callback once tokens are exchanged, to advance
 * a user who was mid-onboarding into the bank-setup step. If the user had
 * already finished onboarding (they skipped Gmail earlier and connected it
 * later via "connect gmail"), we just confirm instead of restarting setup.
 */
async function handleGmailConnected(userId) {
  const user = await db.getUser(userId);

  if (user && user.onboarding_complete) {
    await sendWhatsAppMessage(
      userId,
      `✅ Gmail successfully connected!

Agar bank transactions bhi automatically track karwane hain, "add bank" likh dein.`
    );
    return;
  }

  await sendWhatsAppMessage(userId, '✅ Gmail successfully connected!');
  await stepAskBankName(userId);
  await db.updateUser(userId, {
    onboarding_step: ONBOARDING_STEPS.AWAITING_BANK_NAME,
  });
}

/**
 * Continues onboarding based on the user's current step and their latest
 * WhatsApp message. Returns true if the message was consumed as part of
 * onboarding (caller should stop further processing).
 */
async function continueOnboarding(user, text) {
  const userId = user.whatsapp_id;
  const normalized = text.trim().toLowerCase();

  switch (user.onboarding_step) {
    case ONBOARDING_STEPS.AWAITING_GMAIL: {
      if (SKIP_WORDS.includes(normalized)) {
        await db.updateUser(userId, {
          onboarding_complete: true,
          onboarding_step: ONBOARDING_STEPS.DONE,
        });
        await sendWhatsAppMessage(
          userId,
          `👍 Theek hai, Gmail abhi skip kar diya.

Jab bhi connect karna ho, "connect gmail" likh dein.`
        );
        await sendSetupComplete(userId);
        return true;
      }

      // Still waiting on the OAuth callback; gently remind them.
      await sendWhatsAppMessage(
        userId,
        '📧 Gmail connect karna baaki hai. Upar diye gaye link par click karein — ya "skip" likh kar bina Gmail ke aage badhein.'
      );
      return true;
    }

    case ONBOARDING_STEPS.AWAITING_BANK_NAME:
      await db.updateUser(userId, {
        pending_bank_name: text.trim(),
        onboarding_step: ONBOARDING_STEPS.AWAITING_BANK_SENDER,
      });
      await stepAskBankSender(userId);
      return true;

    case ONBOARDING_STEPS.AWAITING_BANK_SENDER: {
      const senderEmail = text.trim().toLowerCase();
      const bankName = user.pending_bank_name || 'Your Bank';

      const { duplicate } = await db.addBankToUser(userId, bankName, senderEmail);

      if (duplicate) {
        await sendWhatsAppMessage(
          userId,
          `⚠️ Ye sender email (${senderEmail}) pehle se ek bank ke saath configured hai.

Doosra sender email bhejein.`
        );
        return true;
      }

      await sendWhatsAppMessage(
        userId,
        `✅ ${bankName} connected.

Main sirf is sender se aane wali transaction emails process karunga.`
      );

      await db.updateUser(userId, {
        onboarding_complete: true,
        onboarding_step: ONBOARDING_STEPS.DONE,
        pending_bank_name: null,
      });

      await sendSetupComplete(userId);
      return true;
    }

    default:
      return false;
  }
}

/**
 * Handles "Add another bank" for users who already finished onboarding.
 */
async function startAddBankFlow(userId) {
  await db.updateUser(userId, {
    onboarding_step: ONBOARDING_STEPS.AWAITING_BANK_NAME,
  });
  await stepAskBankName(userId);
}

/**
 * Handles "connect gmail" for users who already finished onboarding
 * (typically after skipping Gmail earlier) and now want to connect it.
 */
async function startGmailConnectFlow(userId) {
  await stepAskGmail(userId);
}

module.exports = {
  startOnboarding,
  handleGmailConnected,
  continueOnboarding,
  startAddBankFlow,
  startGmailConnectFlow,
};