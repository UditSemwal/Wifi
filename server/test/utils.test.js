import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, daysBetween, todayInIndia, withDueInfo } from '../src/utils/dates.js';
import { toCsv } from '../src/utils/csv.js';

test('addMonths keeps the billing day across short months', () => {
  assert.equal(addMonths('2027-01-31', 1, 31), '2027-02-28');
  assert.equal(addMonths('2027-02-28', 1, 31), '2027-03-31');
  assert.equal(addMonths('2027-12-15', 1), '2028-01-15');
  assert.equal(addMonths('2028-01-31', 1, 31), '2028-02-29');
});

test('today follows India time, not UTC', () => {
  assert.equal(todayInIndia(new Date('2026-12-21T19:00:00Z')), '2026-12-22');
  assert.equal(daysBetween('2026-12-22', '2026-12-20'), -2);
});

test('an overdue customer owes every month that has come due', () => {
  const customer = { monthly_price: 499.5, billing_day: 10 };
  const today = '2026-12-22';
  const due = (next_due_date) => withDueInfo({ ...customer, next_due_date }, today);
  assert.equal(due('2026-12-24').amount_due, 499.5);
  assert.equal(due('2026-12-10').amount_due, 499.5);
  assert.equal(due('2026-11-10').amount_due, 999);
  assert.equal(due('2026-12-10').days_until_due, -12);
});

test('CSV escapes quotes and blocks formulas', () => {
  const csv = toCsv([['Name', (r) => r.name], ['Amount', (r) => r.amount]], [
    { name: 'Ravi "R", Kumar', amount: 499 },
    { name: '=HYPERLINK("x")', amount: -1 },
  ]);
  assert.equal(csv, '\uFEFFName,Amount\r\n"Ravi ""R"", Kumar",499\r\n"\'=HYPERLINK(""x"")",-1\r\n');
});
