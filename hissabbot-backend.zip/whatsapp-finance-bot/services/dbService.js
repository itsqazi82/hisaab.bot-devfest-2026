const { v4: uuidv4 } = require('uuid');
const supabase = require('../config/supabase');
const { CATEGORIES, ONBOARDING_STEPS } = require('../config/constants');

// ------------------------------------------------
// USERS
// ------------------------------------------------

async function getUser(whatsappId) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('whatsapp_id', whatsappId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function getOrCreateUser(whatsappId) {
  const existing = await getUser(whatsappId);
  if (existing) return existing;

  const { data, error } = await supabase
    .from('users')
    .insert({
      whatsapp_id: whatsappId,
      onboarding_step: ONBOARDING_STEPS.NEW,
      categories: CATEGORIES,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function updateUser(whatsappId, fields) {
  const { data, error } = await supabase
    .from('users')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('whatsapp_id', whatsappId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function addBankToUser(whatsappId, bankName, senderEmail) {
  const user = await getUser(whatsappId);
  const banks = Array.isArray(user.banks) ? [...user.banks] : [];
  const bankSenders = Array.isArray(user.bank_senders)
    ? [...user.bank_senders]
    : [];

  // Duplicate bank-email protection
  const alreadyExists = bankSenders.includes(senderEmail);
  if (alreadyExists) {
    return { user, duplicate: true };
  }

  banks.push({ name: bankName, senderEmail });
  bankSenders.push(senderEmail);

  const updated = await updateUser(whatsappId, {
    banks,
    bank_senders: bankSenders,
  });

  return { user: updated, duplicate: false };
}

async function getAllGmailConnectedUsers() {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('gmail_connected', true);

  if (error) throw error;
  return data || [];
}

// ------------------------------------------------
// OAUTH STATES
// ------------------------------------------------

async function createOAuthState(userId) {
  const state = uuidv4();
  const { error } = await supabase
    .from('oauth_states')
    .insert({ state, user_id: userId });

  if (error) throw error;
  return state;
}

async function consumeOAuthState(state) {
  const { data, error } = await supabase
    .from('oauth_states')
    .select('*')
    .eq('state', state)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  // Expire states older than 15 minutes
  const ageMs = Date.now() - new Date(data.created_at).getTime();
  await supabase.from('oauth_states').delete().eq('state', state);

  if (ageMs > 15 * 60 * 1000) return null;
  return data.user_id;
}

// ------------------------------------------------
// EXPENSES
// ------------------------------------------------

async function createExpense(expense) {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      user_id: expense.userId,
      amount: expense.amount,
      currency: expense.currency || 'PKR',
      merchant: expense.merchant,
      category: expense.category,
      transaction_type: expense.transactionType,
      description: expense.description,
      source: expense.source,
      transaction_date: expense.transactionDate || new Date().toISOString(),
      bank_email_id: expense.bankEmailId || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function getExpensesInRange(userId, startDate, endDate, category = null) {
  let query = supabase
    .from('expenses')
    .select('*')
    .eq('user_id', userId)
    .gte('transaction_date', startDate)
    .lte('transaction_date', endDate)
    .order('transaction_date', { ascending: false });

  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

async function getRecentExpenses(userId, limit = 5) {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

async function getLastTransaction(userId) {
  const rows = await getRecentExpenses(userId, 1);
  return rows[0] || null;
}

// ------------------------------------------------
// PROCESSED EMAILS (duplicate protection)
// ------------------------------------------------

async function isEmailProcessed(messageId) {
  const { data, error } = await supabase
    .from('processed_emails')
    .select('message_id')
    .eq('message_id', messageId)
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

async function markEmailProcessed(messageId, userId) {
  const { error } = await supabase
    .from('processed_emails')
    .insert({ message_id: messageId, user_id: userId });

  // Ignore unique-violation races (email processed concurrently)
  if (error && error.code !== '23505') throw error;
}

module.exports = {
  getUser,
  getOrCreateUser,
  updateUser,
  addBankToUser,
  getAllGmailConnectedUsers,
  createOAuthState,
  consumeOAuthState,
  createExpense,
  getExpensesInRange,
  getRecentExpenses,
  getLastTransaction,
  isEmailProcessed,
  markEmailProcessed,
};
