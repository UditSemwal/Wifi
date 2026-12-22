// All dates are plain "YYYY-MM-DD" strings. Hosting servers run on UTC, so
// "today" is always worked out for India.
const DAY_MS = 24 * 60 * 60 * 1000;

const toUtc = (date) => new Date(`${date}T00:00:00Z`);
const toText = (date) => date.toISOString().slice(0, 10);

export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

export function addDays(date, days) {
  return toText(new Date(toUtc(date).getTime() + days * DAY_MS));
}

// Whole days from one date to another. Negative when "to" is earlier.
export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export const dayOfMonth = (date) => Number(date.slice(8, 10));

// Same rule as record_payment() in schema.sql: keep the billing day,
// or use the last day when the month is shorter.
export function addMonths(date, months, billingDay = dayOfMonth(date)) {
  const [year, month] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return toText(new Date(Date.UTC(year, month - 1 + months, Math.min(billingDay, lastDay))));
}

// Adds what the customer owes today. An overdue customer owes one month
// for every due date that has already come.
export function withDueInfo(customer, today = todayInIndia()) {
  let monthsDue = 0;
  while (
    monthsDue < 120 &&
    addMonths(customer.next_due_date, monthsDue, customer.billing_day) <= today
  ) {
    monthsDue += 1;
  }
  const months = Math.max(1, monthsDue);
  return {
    ...customer,
    days_until_due: daysBetween(today, customer.next_due_date),
    months_due: months,
    amount_due: Math.round(Number(customer.monthly_price) * months * 100) / 100,
  };
}
