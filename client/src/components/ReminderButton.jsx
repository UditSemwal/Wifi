import { MessageCircle } from 'lucide-react';
import { BUSINESS_NAME } from '../utils/business.js';
import { isLocalSite, payPageLink } from '../utils/upi.js';
import { reminderLink } from '../utils/whatsapp.js';
import { buttonClass } from './ui.jsx';

// Opens WhatsApp with the reminder already written.
export function ReminderButton({ customer }) {
  const payLink = isLocalSite() ? null : payPageLink(customer);
  return (
    <a
      href={reminderLink(customer, BUSINESS_NAME, payLink)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClass('whatsapp')}
    >
      <MessageCircle size={20} aria-hidden="true" />
      Remind
      <span className="sr-only">{customer.name} on WhatsApp</span>
    </a>
  );
}
