import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../api/useApi.js';
import { ClaimList } from '../components/ClaimList.jsx';
import { PaymentForm } from '../components/PaymentForm.jsx';
import { ReminderButton } from '../components/ReminderButton.jsx';
import { Button, LoadState } from '../components/ui.jsx';
import { customerWire, Wire } from '../components/Wire.jsx';
import { dueText, formatDate, formatMoney } from '../utils/format.js';

export function Dashboard() {
  const state = useApi('/dashboard');
  const [paying, setPaying] = useState(null);
  const { reload } = state;

  // Check for new UPI messages every minute, and when the owner returns to the app.
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && reload();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reload]);

  return (
    <>
      <LoadState state={state}>{state.data && <Content data={state.data} onPay={setPaying} onChanged={reload} />}</LoadState>
      {paying && (
        <PaymentForm
          customer={paying}
          onClose={() => setPaying(null)}
          onSaved={() => {
            setPaying(null);
            state.reload();
          }}
        />
      )}
    </>
  );
}

function Content({ data, onPay, onChanged }) {
  const due = data.due_customers;
  const total = due.reduce((sum, customer) => sum + customer.amount_due, 0);

  if (data.total_customers === 0) {
    return (
      <section className="rounded-lg bg-white p-6">
        <h1 className="text-[28px] font-semibold">Set up NetBill</h1>
        <p className="mt-2">First add your internet plans. Then add your customers.</p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
          <Link to="/plans" className="font-semibold text-blue underline">Add plans</Link>
          <Link to="/customers" className="font-semibold text-blue underline">Add customers</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {data.pending_claims.length > 0 && <ClaimList claims={data.pending_claims} onChanged={onChanged} />}

      <section>
        <h1 className="text-[28px] leading-tight font-semibold">
          {due.length === 0
            ? 'No payments due right now'
            : `Collect ${formatMoney(total)} from ${due.length} customer${due.length === 1 ? '' : 's'}`}
        </h1>
        <p className="mt-1 text-soft">Overdue, or due within 3 days.</p>

        {due.length > 0 && (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-lg bg-white">
            {due.map((customer) => (
              <DueRow key={customer.id} customer={customer} onPay={() => onPay(customer)} />
            ))}
          </ul>
        )}
      </section>

      <MonthSummary data={data} />
    </div>
  );
}

function DueRow({ customer, onPay }) {
  const overdue = customer.days_until_due < 0;
  return (
    <li className="flex">
      <Wire {...customerWire(customer)} />
      <div className="min-w-0 flex-1 p-4 sm:flex sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/customers/${customer.id}`} className="text-lg font-semibold break-words hover:underline">
              {customer.name}
            </Link>
            <p className={overdue ? 'font-medium text-orange' : 'font-medium text-blue'}>
              {dueText(customer.days_until_due)}
            </p>
            <p className="text-[15px] text-soft">{formatDate(customer.next_due_date)}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xl font-semibold tabular-nums">{formatMoney(customer.amount_due)}</p>
            {customer.months_due > 1 && <p className="text-[15px] text-soft">{customer.months_due} months</p>}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-0 sm:flex">
          <ReminderButton customer={customer} />
          <Button variant="outline" onClick={onPay}>
            Mark paid
          </Button>
        </div>
      </div>
    </li>
  );
}

function MonthSummary({ data }) {
  const month = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(data.today),
  );
  const rows = [
    ['Paid this month', data.paid_this_month],
    ['Pending this month', data.pending_this_month],
    ['Total customers', `${data.total_customers} (${data.active_customers} active)`],
    ['Unresolved complaints', data.open_complaints],
    ['Collected since start', formatMoney(data.collected_total)],
  ];

  return (
    <section className="rounded-lg bg-white p-5">
      <h2 className="text-lg font-semibold">{month}</h2>
      <p className="mt-1 text-[34px] leading-tight font-semibold text-green tabular-nums">
        {formatMoney(data.collected_this_month)}
      </p>
      <p className="text-soft">collected this month</p>
      <dl className="mt-4 divide-y divide-line border-t border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5">
            <dt>{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
