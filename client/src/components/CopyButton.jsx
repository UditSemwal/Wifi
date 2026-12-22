import { useState } from 'react';
import { Button } from './ui.jsx';

export function CopyButton({ text, label, done, variant = 'outline' }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false); // Not allowed here; the text can still be copied by hand.
    }
  }

  return (
    <Button variant={variant} onClick={copy}>
      {copied ? done : label}
    </Button>
  );
}
