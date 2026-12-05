const axios = require('axios');

const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const GRAPH_API_VERSION = process.env.GRAPH_API_VERSION || 'v21.0';

const GRAPH_URL = `https://graph.facebook.com/${GRAPH_API_VERSION}/${PHONE_NUMBER_ID}/messages`;

/**
 * Send a plain text WhatsApp message through the Meta WhatsApp Cloud API
 * (using the free TEST NUMBER during development).
 * @param {string} to - recipient number in international format, no "+", e.g. "923001234567"
 * @param {string} text - message body
 */
async function sendWhatsAppMessage(to, text) {
  if (!TOKEN || !PHONE_NUMBER_ID) {
    throw new Error('WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID not configured.');
  }

  try {
    const response = await axios.post(
      GRAPH_URL,
      {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: text, preview_url: false },
      },
      {
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (err) {
    console.error(
      'Meta WhatsApp send error:',
      err.response ? JSON.stringify(err.response.data) : err.message
    );
    throw err;
  }
}

/**
 * Extracts the normalized incoming message from a Meta WhatsApp Cloud API
 * webhook payload. Returns:
 *   { userId, type: 'text', text }
 *   { userId, type: 'image', mediaId }
 *   { userId, type: 'audio', mediaId }
 *   null (for status callbacks or unsupported message types)
 */
function extractIncomingMessage(body) {
  try {
    const entry = body.entry && body.entry[0];
    const change = entry && entry.changes && entry.changes[0];
    const value = change && change.value;
    const message = value && value.messages && value.messages[0];

    if (!message) return null; // e.g. a "statuses" callback, not an actual message

    const userId = message.from; // WhatsApp's own userId, always trusted
    if (!userId) return null;

    if (message.type === 'text') {
      const text = (message.text && message.text.body ? message.text.body : '').trim();
      if (!text) return null;
      return { userId, type: 'text', text };
    }

    if (message.type === 'image') {
      const mediaId = message.image && message.image.id;
      if (!mediaId) return null;
      return { userId, type: 'image', mediaId };
    }

    if (message.type === 'audio') {
      const mediaId = message.audio && message.audio.id;
      if (!mediaId) return null;
      return { userId, type: 'audio', mediaId };
    }

    return null; // ignore video/documents/etc for now
  } catch (err) {
    console.error('Failed to parse Meta WhatsApp webhook payload:', err.message);
    return null;
  }
}

/**
 * Verifies a Meta webhook GET verification request (called when you first
 * configure the webhook URL in the Meta App dashboard).
 * @returns {string|null} the hub.challenge value to echo back, or null if verification failed
 */
function verifyWebhookChallenge(query) {
  const mode = query['hub.mode'];
  const token = query['hub.verify_token'];
  const challenge = query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    return challenge;
  }
  return null;
}

/**
 * Meta media IDs aren't directly downloadable URLs — you first fetch a
 * short-lived URL from the Graph API, then download the actual bytes from
 * that URL with the same access token.
 */
async function getMediaUrl(mediaId) {
  const response = await axios.get(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${mediaId}`,
    { headers: { Authorization: `Bearer ${TOKEN}` } }
  );
  return response.data.url;
}

/**
 * Downloads the actual image bytes and returns them as a base64 string,
 * ready to hand to Groq's vision model.
 */
async function downloadMediaAsBase64(mediaUrl) {
  const response = await axios.get(mediaUrl, {
    headers: { Authorization: `Bearer ${TOKEN}` },
    responseType: 'arraybuffer',
  });
  return Buffer.from(response.data).toString('base64');
}

/**
 * Downloads the actual audio bytes as a raw Buffer (not base64) — Groq's
 * transcription API needs a real file, not an inline data URL.
 */
async function downloadMediaBuffer(mediaUrl) {
  const response = await axios.get(mediaUrl, {
    headers: { Authorization: `Bearer ${TOKEN}` },
    responseType: 'arraybuffer',
  });
  return Buffer.from(response.data);
}

module.exports = {
  sendWhatsAppMessage,
  extractIncomingMessage,
  verifyWebhookChallenge,
  getMediaUrl,
  downloadMediaAsBase64,
  downloadMediaBuffer,
};