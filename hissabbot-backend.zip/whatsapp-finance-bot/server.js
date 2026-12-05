require('dotenv').config();

const express = require('express');
const cron = require('node-cron');

const db = require('./services/dbService');
const gmailService = require('./services/gmailService');
const {
  extractIncomingMessage,
  verifyWebhookChallenge,
} = require('./services/whatsappService');
const { routeIncomingMessage } = require('./utils/messageRouter');
const onboardingHandler = require('./handlers/onboardingHandler');
const bankTransactionHandler = require('./handlers/bankTransactionHandler');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ================================================
// HEALTH CHECK
// ================================================
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'whatsapp-finance-bot' });
});

// ================================================
// WHATSAPP WEBHOOK (Meta WhatsApp Cloud API - TEST NUMBER)
// ================================================

// Meta calls this once, when you first save the webhook URL + verify token
// in the Meta App Dashboard (WhatsApp > Configuration > Webhook). It must
// echo back hub.challenge if hub.verify_token matches WEBHOOK_VERIFY_TOKEN.
app.get('/whatsappWebhook', (req, res) => {
  const challenge = verifyWebhookChallenge(req.query);

  if (challenge) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Meta calls this for every incoming message and every status update
// (sent/delivered/read) once you've subscribed the app to the "messages"
// webhook field.
app.post('/whatsappWebhook', async (req, res) => {
  // Respond immediately so Meta doesn't retry/timeout; do the real work
  // after responding.
  res.sendStatus(200);

  try {
    const incoming = extractIncomingMessage(req.body);
    if (!incoming) return; // e.g. a delivery/read status callback, not a message

    await routeIncomingMessage(incoming.userId, incoming);
  } catch (err) {
    console.error('Error handling WhatsApp webhook:', err);
  }
});

// ================================================
// GMAIL OAUTH
// ================================================

// Started from a WhatsApp deep link generated during onboarding: the link
// already encodes a random state, so this route just needs userId to build
// a fresh one when called directly (e.g. for testing in a browser).
app.get('/auth/gmail', async (req, res) => {
  const userId = req.query.userId;
  if (!userId) {
    return res.status(400).send('Missing userId query parameter.');
  }

  const state = await db.createOAuthState(userId);
  const authUrl = gmailService.getAuthUrl(state);
  res.redirect(authUrl);
});

app.get('/auth/gmail/callback', async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    return res.status(400).send(`Google OAuth error: ${error}`);
  }
  if (!code || !state) {
    return res.status(400).send('Missing code or state.');
  }

  try {
    const userId = await db.consumeOAuthState(state);
    if (!userId) {
      return res.status(400).send('OAuth state is invalid or expired. Please restart Gmail connection from WhatsApp.');
    }

    const { refreshToken, email } = await gmailService.exchangeCodeForTokens(code);

    if (!refreshToken) {
      return res.status(400).send(
        'Google did not return a refresh token. Please revoke access at https://myaccount.google.com/permissions and try connecting again.'
      );
    }

    await db.updateUser(userId, {
      gmail_connected: true,
      gmail_email: email,
      gmail_refresh_token: refreshToken,
      gmail_connected_at: new Date().toISOString(),
    });

    await onboardingHandler.handleGmailConnected(userId);

    res.send('✅ Gmail connected successfully! You can return to WhatsApp now.');
  } catch (err) {
    console.error('Gmail OAuth callback error:', err);
    res.status(500).send('Something went wrong connecting Gmail. Please try again from WhatsApp.');
  }
});

// ================================================
// SCHEDULED GMAIL POLLING (near-real-time, every 5 minutes)
// ================================================
cron.schedule('*/5 * * * *', async () => {
  console.log('[cron] Checking connected users\' Gmail for new bank transactions...');
  try {
    await bankTransactionHandler.processAllUsers();
  } catch (err) {
    console.error('[cron] processAllUsers failed:', err);
  }
});

// ================================================
// START SERVER
// ================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 whatsapp-finance-bot running on port ${PORT}`);
});