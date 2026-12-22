// Builds free wa.me links. WhatsApp opens with the message ready,
// and the owner taps send. Nothing is sent automatically.
import { formatDate, formatMoney } from './format.js';

export function reminderMessage(customer, businessName, payLink) {
  const { name, amount_due, months_due, next_due_date, days_until_due } = customer;
  const amount = formatMoney(amount_due);
  const date = formatDate(next_due_date);
  const months = months_due > 1 ? ` (${months_due} mahine ka)` : '';

  let detail;
  if (days_until_due < 0) {
    detail = `Aapka WiFi bill ${amount}${months} pending hai. Due date ${date} thi. Kripya jaldi payment kar dein, taaki internet chalta rahe.`;
  } else if (days_until_due === 0) {
    detail = `Aapka WiFi bill ${amount}${months} aaj (${date}) due hai. Kripya aaj payment kar dein.`;
  } else {
    detail = `Aapka WiFi bill ${amount}${months} ${date} ko due hai. Kripya time par payment kar dein.`;
  }

  return [
    `Namaste ${name} ji,`,
    detail,
    ...(payLink ? [`UPI se pay karne ke liye:\n${payLink}`] : []),
    'Agar payment ho chuka hai to is message ko ignore karein.',
    `Dhanyavaad,\n${businessName}`,
  ].join('\n\n');
}

export function reminderLink(customer, businessName, payLink) {
  const text = encodeURIComponent(reminderMessage(customer, businessName, payLink));
  return `https://wa.me/91${customer.phone}?text=${text}`;
}

// Sent by the customer to the owner after paying.
export function paidLink({ ownerPhone, name, amount, utr }) {
  const text = [
    'Namaste, maine WiFi ka bill UPI se pay kar diya hai.',
    `Naam: ${name}\nAmount: ${formatMoney(amount)}\nUTR: ${utr}`,
  ].join('\n\n');
  return `https://wa.me/91${ownerPhone}?text=${encodeURIComponent(text)}`;
}
