import { useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatMoney, today } from '../utils/format.js';
import { CustomerPicker } from './CustomerPicker.jsx';
import { Button, Field, FormError, Sheet } from './ui.jsx';
import { useSubmit } from './useSubmit.js';

const priceFor = (customer, months) =>
  customer ? String(Math.round(customer.monthly_price * months * 100) / 100) : '';

export function PaymentForm({ customer: initial = null, onClose, onSaved }) {
  const toast = useToast();
  // One ID per form: if the same payment is sent twice, the server saves it once.
  const [requestId] = useState(newId);
  const [customer, setCustomer] = useState(initial);
  const [months, setMonths] = useState(1);
  const [amount, setAmount] = useState(priceFor(initial, 1));
  const [paidOn, setPaidOn] = useState(today());
  const [mode, setMode] = useState('cash');

  const { submit, busy, fields, message } = useSubmit(async () => {
    const payment = await api.post('/payments', {
      request_id: requestId,
      customer_id: customer?.id,
      amount,
      months,
      paid_on: paidOn,
      mode,
    });
    toast(`Payment saved. Next due ${formatDate(payment.new_due_date)}`);
    onSaved();
  });

  function chooseCustomer(next) {
    setCustomer(next);
    setAmount(priceFor(next, months));
  }

  function chooseMonths(next) {
    setMonths(next);
    setAmount(priceFor(customer, next));
  }

  return (
    <Sheet title="Record payment" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <CustomerPicker
          value={customer}
          onChange={chooseCustomer}
          error={fields.customer_id && 'Choose a customer.'}
        />

        {customer && (
          <p className="text-soft">
            Due {formatDate(customer.next_due_date)}. Pending: {formatMoney(customer.amount_due)}
            {customer.months_due > 1 && ` for ${customer.months_due} months`}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Months paid" error={fields.months}>
            {(props) => (
              <select {...props} value={months} onChange={(e) => chooseMonths(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i === 0 ? '1 month' : `${i + 1} months`}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Amount (₹)" error={fields.amount}>
            {(props) => (
              <input
                {...props}
                type="number"
                inputMode="decimal"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            )}
          </Field>
        </div>

        <Field label="Payment date" error={fields.paid_on}>
          {(props) => (
            <input {...props} type="date" max={today()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          )}
        </Field>

        <fieldset>
          <legend className="mb-1 font-medium">Paid by</legend>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['cash', 'Cash'],
              ['upi', 'UPI'],
            ].map(([value, label]) => (
              <label
                key={value}
                className="flex min-h-12 items-center gap-3 rounded-md border border-[#8793aa] px-3 font-medium has-checked:border-ink has-checked:bg-ground"
              >
                <input
                  type="radio"
                  name="mode"
                  className="size-5 accent-ink"
                  checked={mode === value}
                  onChange={() => setMode(value)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <FormError message={message} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Saving…' : 'Save payment'}
        </Button>
      </form>
    </Sheet>
  );
}

// crypto.randomUUID is missing when a phone opens the app over plain http
// (for example http://192.168.1.5:5173), so build the same kind of ID by hand.
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
