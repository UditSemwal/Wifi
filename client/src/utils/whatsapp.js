// Builds a free wa.me link. WhatsApp opens with the message ready,
// and the owner taps send. Nothing is sent automatically.
import { formatDate, formatMoney } from './format.js';

export function reminderMessage(customer, businessName) {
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
    'Agar payment ho chuka hai to is message ko ignore karein.',
    `Dhanyavaad,\n${businessName}`,
  ].join('\n\n');
}

export function reminderLink(customer, businessName) {
  const text = encodeURIComponent(reminderMessage(customer, businessName));
  return `https://wa.me/91${customer.phone}?text=${text}`;
}
