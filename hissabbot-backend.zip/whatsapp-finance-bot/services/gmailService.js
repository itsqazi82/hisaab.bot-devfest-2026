const { google } = require('googleapis');

function buildOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GMAIL_REDIRECT_URI
  );
}

/**
 * Builds the Google consent screen URL for a given OAuth state token.
 */
function getAuthUrl(state) {
  const oauth2Client = buildOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline', // needed to receive a refresh_token
    prompt: 'consent', // force refresh_token on every connect
    scope: ['https://www.googleapis.com/auth/gmail.readonly', 'openid', 'email'],
    state,
  });
}

/**
 * Exchanges an authorization code for tokens, and fetches the connected
 * Gmail address.
 */
async function exchangeCodeForTokens(code) {
  const oauth2Client = buildOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  const oauth2 = google.oauth2({ auth: oauth2Client, version: 'v2' });
  const { data } = await oauth2.userinfo.get();

  return {
    refreshToken: tokens.refresh_token || null,
    email: data.email,
  };
}

function clientFromRefreshToken(refreshToken) {
  const oauth2Client = buildOAuthClient();
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return oauth2Client;
}

/**
 * Searches a user's Gmail for recent messages from their configured bank
 * senders only (never scans the whole inbox).
 * @returns {Promise<Array<{id: string}>>}
 */
async function listBankMessages(refreshToken, bankSenders, afterTimestamp) {
  if (!bankSenders || bankSenders.length === 0) return [];

  const auth = clientFromRefreshToken(refreshToken);
  const gmail = google.gmail({ version: 'v1', auth });

  const fromClause = bankSenders.map((s) => `from:${s}`).join(' OR ');

  // afterTimestamp is a JS Date/ISO string; Gmail's `after:` needs Unix seconds
  const afterSeconds = Math.floor(new Date(afterTimestamp).getTime() / 1000);
  const query = `(${fromClause}) after:${afterSeconds}`;

  const { data } = await gmail.users.messages.list({
    userId: 'me',
    q: query,
    maxResults: 25,
  });

  return data.messages || [];
}

/**
 * Fetches a single Gmail message and returns a flattened {subject, body}
 * suitable for passing to the AI parser.
 */
async function getMessageContent(refreshToken, messageId) {
  const auth = clientFromRefreshToken(refreshToken);
  const gmail = google.gmail({ version: 'v1', auth });

  const { data } = await gmail.users.messages.get({
    userId: 'me',
    id: messageId,
    format: 'full',
  });

  const headers = data.payload.headers || [];
  const subjectHeader = headers.find((h) => h.name === 'Subject');
  const subject = subjectHeader ? subjectHeader.value : '';

  const body = extractPlainText(data.payload);

  return { subject, body: body.slice(0, 4000) }; // cap length sent to the AI
}

function extractPlainText(payload) {
  if (!payload) return '';

  if (payload.body && payload.body.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.parts) {
    const textPart =
      payload.parts.find((p) => p.mimeType === 'text/plain') ||
      payload.parts.find((p) => p.mimeType === 'text/html') ||
      payload.parts[0];

    if (textPart) {
      if (textPart.body && textPart.body.data) {
        return decodeBase64Url(textPart.body.data);
      }
      if (textPart.parts) {
        return extractPlainText(textPart);
      }
    }
  }

  return '';
}

function decodeBase64Url(data) {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf-8');
}

module.exports = {
  getAuthUrl,
  exchangeCodeForTokens,
  listBankMessages,
  getMessageContent,
};
