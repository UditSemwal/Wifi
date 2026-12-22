import { useState } from 'react';
import { BUSINESS_NAME } from '../utils/business.js';
import { Button, buttonClass, Field, Sheet } from './ui.jsx';

// Lets the owner copy or share the public complaint page.
export function ComplaintLink({ onClose }) {
  const link = `${window.location.origin}/complaint`;
  const isLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const [copied, setCopied] = useState(false);

  const message = `Internet mein koi problem hai? Apni complaint yahan bhejein:\n${link}\n\n${BUSINESS_NAME}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false); // Not allowed here; the link can still be copied by hand.
    }
  }

  return (
    <Sheet title="Customer complaint link" onClose={onClose}>
      <p>
        Customers open this link and send a complaint with their registered mobile number. They do not need to log in.
      </p>
      {isLocal && (
        <p className="mt-4 border-l-4 border-blue bg-ground px-3 py-2">
          This link works only on this computer. Put NetBill online before sharing it.
        </p>
      )}
      <div className="mt-4">
        <Field label="Link">
          {(props) => <input {...props} readOnly value={link} onFocus={(e) => e.target.select()} />}
        </Field>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={copy}>
          {copied ? 'Copied' : 'Copy link'}
        </Button>
        {isLocal ? (
          <Button variant="outline" onClick={() => window.open(link, '_blank', 'noopener')}>
            Open page
          </Button>
        ) : (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass('whatsapp')}
          >
            WhatsApp
          </a>
        )}
      </div>
    </Sheet>
  );
}
