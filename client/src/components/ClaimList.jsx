import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatDay, formatMoney } from '../utils/format.js';
import { Button, FormError, Sheet } from './ui.jsx';
import { useSubmit } from './useSubmit.js';
import { Wire } from './Wire.jsx';

const monthText = (months) => (months === 1 ? '1 month' : `${months} months`);

// Customers who say they have paid by UPI. The owner checks the bank first.
export function ClaimList({ claims, onChanged }) {
  const [checking, setChecking] = useState(null);

  return (
    <section>
      <h2 className="text-xl font-semibold">
        {claims.length === 1 ? '1 UPI payment to check' : `${claims.length} UPI payments to check`}
      </h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-lg bg-white">
        {claims.map((claim) => (
          <li key={claim.id} className="flex">
            <Wire color="var(--color-green)" striped />
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <Link to={`/customers/${claim.customer_id}`} className="text-lg font-semibold break-words hover:underline">
                  {claim.customer?.name}
                </Link>
                <p>
                  Says {formatMoney(claim.amount)} paid for {monthText(claim.months)}
                </p>
                <p className="text-[15px] text-soft">
                  UTR {claim.utr}, {formatDay(claim.created_at)}
                </p>
              </div>
              <Button onClick={() => setChecking(claim)}>Check</Button>
            </div>
          </li>
        ))}
      </ul>

      {checking && (
        <CheckSheet
          claim={checking}
          onClose={() => setChecking(null)}
          onDone={() => {
            setChecking(null);
            onChanged();
          }}
        />
      )}
    </section>
  );
}

function CheckSheet({ claim, onClose, onDone }) {
  const toast = useToast();
  const confirm = useSubmit(async () => {
    await api.post(`/claims/${claim.id}/confirm`);
    toast('Payment confirmed');
    onDone();
  });
  const reject = useSubmit(async () => {
    await api.post(`/claims/${claim.id}/reject`);
    toast('Payment message rejected');
    onDone();
  });
  const busy = confirm.busy || reject.busy;

  return (
    <Sheet title="Check your bank first" onClose={onClose}>
      <p>
        Open your bank or UPI app. Did <strong>{formatMoney(claim.amount)}</strong> arrive with this UTR number?
      </p>
      <p className="mt-3 rounded-md bg-ground px-3 py-3 text-2xl font-semibold tabular-nums">{claim.utr}</p>
      <p className="mt-3">
        Do not trust a screenshot. Confirming records the payment for {claim.customer?.name} and moves the due date
        {claim.customer && ` (now ${formatDate(claim.customer.next_due_date)})`} by {monthText(claim.months)}.
      </p>
      <p className="mt-3 text-soft">Reject it if the money did not come, or if you already recorded this payment.</p>
      <FormError message={confirm.message || reject.message} />
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="danger" onClick={reject.submit} disabled={busy}>
          Reject
        </Button>
        <Button variant="whatsapp" onClick={confirm.submit} disabled={busy}>
          {confirm.busy ? 'Saving…' : 'Money received'}
        </Button>
      </div>
    </Sheet>
  );
}
