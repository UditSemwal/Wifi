// The coloured cable on the left of a customer row shows the bill status.
// The same status is always written in words too.
export function customerWire({ status, days_until_due }) {
  if (status === 'inactive') return { color: 'var(--color-brown)' };
  if (days_until_due < 0) return { color: 'var(--color-orange)' };
  if (days_until_due <= 3) return { color: 'var(--color-blue)', striped: true };
  return { color: 'var(--color-green)' };
}

export function Wire({ color, striped }) {
  return (
    <span aria-hidden="true" className={`wire ${striped ? 'wire-striped' : ''}`} style={{ '--wire': color }} />
  );
}
