import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatMoney } from '../utils/format.js';
import { ConfirmSheet } from './ui.jsx';
import { useSubmit } from './useSubmit.js';

const MODES = { cash: 'Cash', upi: 'UPI' };

export function PaymentList({ payments, showCustomer, onChanged }) {
  const toast = useToast();
  const [undoing, setUndoing] = useState(null);
  const { submit, busy, message } = useSubmit(async () => {
    await api.delete(`/payments/${undoing.id}`);
    toast('Payment undone');
    setUndoing(null);
    onChanged();
  });

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
        {payments.map((payment) => (
          <li key={payment.id} className="flex justify-between gap-3 py-3 pr-2 pl-4">
            <div className="min-w-0">
              {showCustomer && (
                <Link
                  to={`/customers/${payment.customer_id}`}
                  className="text-lg font-semibold break-words hover:underline"
                >
                  {payment.customer?.name}
                </Link>
              )}
              <p>
                {formatDate(payment.paid_on)}, {MODES[payment.mode]}
              </p>
              <p className="text-[15px] text-soft">
                {payment.months > 1 && `${payment.months} months. `}Next due {formatDate(payment.new_due_date)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <p className="px-2 text-lg font-semibold text-green tabular-nums">{formatMoney(payment.amount)}</p>
              <button
                type="button"
                onClick={() => setUndoing(payment)}
                className="min-h-11 px-2 font-medium text-blue underline"
              >
                Undo
              </button>
            </div>
          </li>
        ))}
      </ul>

      {undoing && (
        <ConfirmSheet
          title="Undo payment?"
          text={`${formatMoney(undoing.amount)} from ${undoing.customer?.name ?? 'this customer'} will be removed. The due date goes back to ${formatDate(undoing.previous_due_date)}.`}
          action="Undo payment"
          busy={busy}
          error={message}
          onConfirm={submit}
          onClose={() => setUndoing(null)}
        />
      )}
    </>
  );
}
