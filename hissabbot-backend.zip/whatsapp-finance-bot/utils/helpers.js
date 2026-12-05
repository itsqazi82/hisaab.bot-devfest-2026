const { CATEGORY_EMOJI } = require('../config/constants');

function formatPKR(amount) {
  return `PKR ${Number(amount).toLocaleString('en-PK')}`;
}

function categoryEmoji(category) {
  return CATEGORY_EMOJI[category] || '📦';
}

/**
 * Returns [startISO, endISO] for the current calendar month.
 */
function currentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return [start.toISOString(), end.toISOString()];
}

/**
 * Returns [startISO, endISO] for the previous calendar month.
 */
function lastMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  return [start.toISOString(), end.toISOString()];
}

/**
 * Given a free-text period like "September", "current_month", "today",
 * returns a [startISO, endISO, label] tuple. Falls back to current month.
 */
function resolvePeriod(period) {
  if (!period || period === 'current_month') {
    const [start, end] = currentMonthRange();
    return [start, end, monthLabel(new Date())];
  }

  if (period === 'last_month') {
    const [start, end] = lastMonthRange();
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return [start, end, monthLabel(d)];
  }

  if (period === 'today') {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59
    );
    return [start.toISOString(), end.toISOString(), 'Today'];
  }

  // Try to match a named month, e.g. "September"
  const monthNames = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december',
  ];
  const idx = monthNames.indexOf(String(period).toLowerCase());
  if (idx !== -1) {
    const now = new Date();
    let year = now.getFullYear();
    if (idx > now.getMonth()) year -= 1; // assume most recent occurrence
    const start = new Date(year, idx, 1);
    const end = new Date(year, idx + 1, 0, 23, 59, 59);
    return [start.toISOString(), end.toISOString(), monthLabel(start)];
  }

  // Fallback: current month
  const [start, end] = currentMonthRange();
  return [start, end, monthLabel(new Date())];
}

function monthLabel(date) {
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

function sumByType(expenses, type) {
  return expenses
    .filter((e) => e.transaction_type === type)
    .reduce((sum, e) => sum + Number(e.amount), 0);
}

function groupByCategory(expenses) {
  const groups = {};
  for (const e of expenses) {
    if (e.transaction_type !== 'expense') continue;
    groups[e.category] = (groups[e.category] || 0) + Number(e.amount);
  }
  return groups;
}

module.exports = {
  formatPKR,
  categoryEmoji,
  currentMonthRange,
  lastMonthRange,
  resolvePeriod,
  monthLabel,
  sumByType,
  groupByCategory,
};
