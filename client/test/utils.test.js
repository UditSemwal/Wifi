import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, dueText, formatMoney } from '../src/utils/format.js';
import { upiLink } from '../src/utils/upi.js';
import { reminderLink, reminderMessage } from '../src/utils/whatsapp.js';

const customer = {
  name: 'Ravi & Sons',
  phone: '9876543210',
  amount_due: 998,
  months_due: 2,
  next_due_date: '2026-11-10',
  days_until_due: -42,
};

test('reminder has the name, amount and due date', () => {
  const message = reminderMessage(customer, 'Sharma Net');
  for (const part of ['Ravi & Sons', '₹998', '2 mahine', '10 Nov 2026', 'Sharma Net']) {
    assert.ok(message.includes(part), part);
  }
});

test('reminder link survives special characters', () => {
  const url = new URL(reminderLink(customer, 'Sharma Net'));
  assert.equal(url.pathname, '/919876543210');
  assert.equal(url.searchParams.get('text'), reminderMessage(customer, 'Sharma Net'));
});

test('reminder includes the payment link only when there is one', () => {
  assert.ok(reminderMessage(customer, 'X', 'https://a.in/pay/1').includes('https://a.in/pay/1'));
  assert.ok(!reminderMessage(customer, 'X').includes('UPI'));
});

test('UPI link has the right ID and a fixed amount', () => {
  const link = upiLink({ upiId: 'ravi.net@okaxis', upiName: 'Ravi & Sons', amount: 499 });
  assert.equal(link, 'upi://pay?pa=ravi.net@okaxis&pn=Ravi%20%26%20Sons&am=499.00&cu=INR&tn=WiFi%20bill');
});

test('formatting', () => {
  assert.equal(formatMoney(123456), '₹1,23,456');
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  assert.equal(dueText(-1), '1 day overdue');
  assert.equal(dueText(0), 'Due today');
});
