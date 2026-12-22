import { isLocalSite } from '../utils/upi.js';
import { CopyButton } from './CopyButton.jsx';
import { buttonClass, Field, Sheet } from './ui.jsx';

// Lets the owner copy a public link or share it on WhatsApp.
// message: (link) => text. phone: optional, opens that customer's chat.
export function ShareLink({ title, text, link, message, phone, onClose }) {
  const isLocal = isLocalSite();

  return (
    <Sheet title={title} onClose={onClose}>
      <p>{text}</p>
      {isLocal && (
        <p className="mt-4 border-l-4 border-blue bg-ground px-3 py-2">
          This link works only on this computer. Open NetBill from its online address to share it.
        </p>
      )}
      <div className="mt-4">
        <Field label="Link">
          {(props) => <input {...props} readOnly value={link} onFocus={(e) => e.target.select()} />}
        </Field>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <CopyButton text={link} label="Copy link" done="Copied" />
        {isLocal ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className={buttonClass('outline')}>
            Open page
          </a>
        ) : (
          <a
            href={`https://wa.me/${phone ? `91${phone}` : ''}?text=${encodeURIComponent(message(link))}`}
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
