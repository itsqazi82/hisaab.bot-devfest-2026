const db = require('../services/dbService');
const groqService = require('../services/groqService');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const {
  formatPKR,
  categoryEmoji,
  resolvePeriod,
  sumByType,
  groupByCategory,
} = require('../utils/helpers');
const { INTENTS } = require('../config/constants');

const HELP_MESSAGE = `🤖 AI Finance Assistant

💸 Add Expense:
'Aaj KFC pe 1200 kharch hue'

💰 Add Income:
'Salary 100000 received'

📊 Reports:
'Is month total expense?'
'Food pe kitna kharch hua?'
'Recent expenses dikhao'

🏦 Banks:
'Add another bank'

📧 Gmail:
'Connect Gmail'`;

/**
 * Classifies the message with Groq, then answers the corresponding
 * finance question. Returns the parsed intent so the caller (message
 * router) can decide whether to fall through to another handler
 * (e.g. add_expense / add_income / add_bank / unknown).
 */
async function handleFinanceQuery(userId, text) {
  const parsed = await groqService.parseFinanceQuery(text);
  const intent = parsed.intent || INTENTS.UNKNOWN;

  switch (intent) {
    case INTENTS.HELP:
      await sendWhatsAppMessage(userId, HELP_MESSAGE);
      break;

    case INTENTS.CATEGORY_TOTAL:
      await handleCategoryTotal(userId, parsed);
      break;

    case INTENTS.MONTHLY_TOTAL:
      await handleMonthlyTotal(userId, parsed);
      break;

    case INTENTS.MONTHLY_INCOME:
      await handleMonthlyIncome(userId, parsed);
      break;

    case INTENTS.BALANCE:
      await handleBalance(userId, parsed);
      break;

    case INTENTS.MONTHLY_SUMMARY:
      await handleMonthlySummary(userId, parsed);
      break;

    case INTENTS.RECENT_TRANSACTIONS:
      await handleRecentTransactions(userId);
      break;

    case INTENTS.LAST_TRANSACTION:
      await handleLastTransaction(userId);
      break;

    default:
      // add_expense / add_income / add_bank / unknown are handled by the caller
      break;
  }

  return intent;
}

async function handleCategoryTotal(userId, parsed) {
  const [start, end, label] = resolvePeriod(parsed.period);
  const expenses = await db.getExpensesInRange(userId, start, end, parsed.category);
  const total = sumByType(expenses, 'expense');

  await sendWhatsAppMessage(
    userId,
    `${categoryEmoji(parsed.category)} ${parsed.category} Spending

${label}:

💸 ${formatPKR(total)}`
  );
}

async function handleMonthlyTotal(userId, parsed) {
  const [start, end, label] = resolvePeriod(parsed.period);
  const expenses = await db.getExpensesInRange(userId, start, end);
  const total = sumByType(expenses, 'expense');

  await sendWhatsAppMessage(
    userId,
    `📊 Total Expense

${label}:

💸 ${formatPKR(total)}`
  );
}

async function handleMonthlyIncome(userId, parsed) {
  const [start, end, label] = resolvePeriod(parsed.period);
  const expenses = await db.getExpensesInRange(userId, start, end);
  const total = sumByType(expenses, 'income');

  await sendWhatsAppMessage(
    userId,
    `💰 Total Income

${label}:

💵 ${formatPKR(total)}`
  );
}

async function handleBalance(userId, parsed) {
  const [start, end, label] = resolvePeriod(parsed.period);
  const expenses = await db.getExpensesInRange(userId, start, end);
  const income = sumByType(expenses, 'income');
  const expense = sumByType(expenses, 'expense');

  await sendWhatsAppMessage(
    userId,
    `💵 Balance

${label}:

💰 Income: ${formatPKR(income)}
💸 Expenses: ${formatPKR(expense)}
💵 Balance: ${formatPKR(income - expense)}`
  );
}

async function handleMonthlySummary(userId, parsed) {
  const [start, end, label] = resolvePeriod(parsed.period);
  const expenses = await db.getExpensesInRange(userId, start, end);

  const income = sumByType(expenses, 'income');
  const expense = sumByType(expenses, 'expense');
  const byCategory = groupByCategory(expenses);

  const categoryLines = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => `${categoryEmoji(cat)} ${cat}: ${formatPKR(amt)}`)
    .join('\n');

  await sendWhatsAppMessage(
    userId,
    `📊 ${label} Summary

💰 Income: ${formatPKR(income)}
💸 Expenses: ${formatPKR(expense)}
💵 Balance: ${formatPKR(income - expense)}

Categories:

${categoryLines || 'No expenses yet.'}`
  );
}

async function handleRecentTransactions(userId) {
  const recent = await db.getRecentExpenses(userId, 5);

  if (recent.length === 0) {
    await sendWhatsAppMessage(userId, 'Abhi tak koi transaction record nahi hui.');
    return;
  }

  const lines = recent
    .map((e) => {
      const sign = e.transaction_type === 'income' ? '+' : '-';
      return `${categoryEmoji(e.category)} ${e.merchant} — ${sign}${formatPKR(
        e.amount
      )} (${e.category})`;
    })
    .join('\n');

  await sendWhatsAppMessage(userId, `🧾 Recent Transactions\n\n${lines}`);
}

async function handleLastTransaction(userId) {
  const last = await db.getLastTransaction(userId);

  if (!last) {
    await sendWhatsAppMessage(userId, 'Abhi tak koi transaction record nahi hui.');
    return;
  }

  const sign = last.transaction_type === 'income' ? '+' : '-';
  await sendWhatsAppMessage(
    userId,
    `🧾 Last Transaction

${categoryEmoji(last.category)} ${last.merchant}
${sign}${formatPKR(last.amount)}
📂 ${last.category}`
  );
}

module.exports = { handleFinanceQuery, HELP_MESSAGE };
