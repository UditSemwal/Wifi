import { useRef, useState } from 'react';

// Runs a save action once at a time and keeps its error for the form.
export function useSubmit(action) {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event?.preventDefault();
    if (running.current) return; // Ignore a second tap.
    const form = event?.currentTarget;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (problem) {
      setError(problem);
      // Take the owner to the first wrong field; it may be scrolled out of view.
      setTimeout(() => form?.querySelector?.('[aria-invalid="true"]')?.focus());
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  const fields = error?.fields ?? {};
  // Field errors show beside their inputs; everything else shows as one message.
  const message = error && Object.keys(fields).length === 0 ? error.message : null;
  return { submit, busy, fields, message };
}
