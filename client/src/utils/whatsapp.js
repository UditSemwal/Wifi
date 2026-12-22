// Builds free wa.me links. WhatsApp opens with the message ready,
// and the owner taps send. Nothing is sent automatically.
import { formatDate, formatMoney } from './format.js';

export function reminderMessage(customer, businessName, payLink) {
  const { name, amount_due, months_due, next_due_date, days_until_due } = customer;
  const amount = formatMoney(amount_due);
  const date = formatDate(next_due_date);
  const months = months_due > 1 ? ` for ${months_due} months` : '';

  let detail;
  if (days_until_due < 0) {
    detail = `Your WiFi bill of ${amount}${months} was due on ${date} and is still unpaid. Please pay soon to keep your internet running.`;
  } else if (days_until_due === 0) {
    detail = `Your WiFi bill of ${amount}${months} is due today (${date}). Please pay today.`;
  } else {
    detail = `Your WiFi bill of ${amount}${months} is due on ${date}. Please pay on time.`;
  }

  return [
    `Hello ${name},`,
    detail,
    ...(payLink ? [`Pay by UPI here:\n${payLink}`] : []),
    'If you have already paid, please ignore this message.',
    `Thank you,\n${businessName}`,
  ].join('\n\n');
}

export function reminderLink(customer, businessName, payLink) {
  const text = encodeURIComponent(reminderMessage(customer, businessName, payLink));
  return `https://wa.me/91${customer.phone}?text=${text}`;
}

// Sent by the customer to the owner after paying.
export function paidLink({ ownerPhone, name, amount, utr }) {
  const text = [
    'Hello, I have paid my WiFi bill by UPI.',
    `Name: ${name}\nAmount: ${formatMoney(amount)}\nUTR: ${utr}`,
  ].join('\n\n');
  return `https://wa.me/91${ownerPhone}?text=${encodeURIComponent(text)}`;
}
