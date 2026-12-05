const CATEGORIES = [
  'Food',
  'Transport',
  'Petrol',
  'Shopping',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Mobile',
  'Bank Fees',
  'Income',
  'Other',
];

const ONBOARDING_STEPS = {
  NEW: 'new',
  AWAITING_GMAIL: 'awaiting_gmail',
  AWAITING_BANK_NAME: 'awaiting_bank_name',
  AWAITING_BANK_SENDER: 'awaiting_bank_sender',
  DONE: 'done',
};

const INTENTS = {
  MONTHLY_TOTAL: 'monthly_total',
  CATEGORY_TOTAL: 'category_total',
  RECENT_TRANSACTIONS: 'recent_transactions',
  LAST_TRANSACTION: 'last_transaction',
  MONTHLY_INCOME: 'monthly_income',
  BALANCE: 'balance',
  MONTHLY_SUMMARY: 'monthly_summary',
  HELP: 'help',
  ADD_EXPENSE: 'add_expense',
  ADD_INCOME: 'add_income',
  ADD_BANK: 'add_bank',
  UNKNOWN: 'unknown',
};

const CATEGORY_EMOJI = {
  Food: '🍔',
  Transport: '🚗',
  Petrol: '⛽',
  Shopping: '🛍',
  Bills: '📄',
  Entertainment: '🎬',
  Health: '🏥',
  Education: '🎓',
  Mobile: '📱',
  'Bank Fees': '🏦',
  Income: '💰',
  Other: '📦',
};

module.exports = { CATEGORIES, ONBOARDING_STEPS, INTENTS, CATEGORY_EMOJI };
