const os = require('os');
const path = require('path');
const fs = require('fs');
const groqService = require('../services/groqService');
const {
  sendWhatsAppMessage,
  getMediaUrl,
  downloadMediaBuffer,
} = require('../services/whatsappService');

const CANNOT_TRANSCRIBE = `⚠️ Voice message samajh nahi aaya.

Thoda saaf boliye ya text mein likh dein.`;

/**
 * Downloads a WhatsApp voice/audio message, transcribes it with Groq
 * Whisper, and returns the transcript text — or null if it failed (an
 * error message has already been sent to the user in that case).
 */
async function transcribeVoiceMessage(userId, mediaId) {
  let tempPath;
  try {
    const mediaUrl = await getMediaUrl(mediaId);
    const buffer = await downloadMediaBuffer(mediaUrl);

    tempPath = path.join(os.tmpdir(), `voice-${userId}-${Date.now()}.ogg`);
    fs.writeFileSync(tempPath, buffer);

    const transcript = await groqService.transcribeAudio(tempPath);

    if (!transcript) {
      await sendWhatsAppMessage(userId, CANNOT_TRANSCRIBE);
      return null;
    }

    return transcript;
  } catch (err) {
    console.error('Voice transcription error:', err.message);
    await sendWhatsAppMessage(userId, CANNOT_TRANSCRIBE);
    return null;
  } finally {
    if (tempPath && fs.existsSync(tempPath)) {
      fs.unlinkSync(tempPath);
    }
  }
}

module.exports = { transcribeVoiceMessage };