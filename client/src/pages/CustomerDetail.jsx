import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Phone } from 'lucide-react';
import { api } from '../api/client.js';
import { useApi } from '../api/useApi.js';
import { ComplaintForm } from '../components/ComplaintForm.jsx';
import { ComplaintList } from '../components/ComplaintList.jsx';
import { CustomerForm } from '../components/CustomerForm.jsx';
import { PaymentForm } from '../components/PaymentForm.jsx';
import { PaymentList } from '../components/PaymentList.jsx';
import { ReminderButton } from '../components/ReminderButton.jsx';
import { ShareLink } from '../components/ShareLink.jsx';
import { Button, ConfirmSheet, LoadState, Pager } from '../components/ui.jsx';
import { customerWire, Wire } from '../components/Wire.jsx';
import { useSubmit } from '../components/useSubmit.js';
import { useToast } from '../context/ToastContext.jsx';
import { BUSINESS_NAME } from '../utils/business.js';
import { payPageLink } from '../utils/upi.js';
import { dueText, formatDate, formatMoney, formatPhone } from '../utils/format.js';

// Same rule as the dashboard: active, and overdue or due within 3 days.
const needsReminder = (customer) => customer.status === 'active' && customer.days_until_due <= 3;

export function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(null); // 'pay' | 'edit' | 'delete' | 'complaint' | 'link'
  const [paymentPage, setPaymentPage] = useState(1);
  const [complaintPage, setComplaintPage] = useState(1);
  const state = useApi(`/customers/${id}`);
  const payments = useApi('/payments', { customer_id: id, page: paymentPage });
  const complaints = useApi('/complaints', { customer_id: id, page: complaintPage });
  const customer = state.data;

  const close = () => setOpen(null);
  const refresh = () => {
    close();
    state.reload();
    payments.reload();
    complaints.reload();
  };

  const remove = useSubmit(async () => {
    await api.delete(`/customers/${id}`);
    toast('Customer deleted');
    navigate('/customers', { replace: true });
  });

  return (
    <>
      <Link to="/customers" className="mb-2 inline-flex min-h-11 items-center gap-2 font-medium text-blue">
        <ArrowLeft size={20} aria-hidden="true" />
        Customers
      </Link>

      <LoadState state={state}>
        {customer && (
          <div className="space-y-8">
            <section className="flex overflow-hidden rounded-lg bg-white">
              <Wire {...customerWire(customer)} />
              <div className="min-w-0 flex-1 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h1 className="min-w-0 text-[28px] leading-tight font-semibold break-words">{customer.name}</h1>
                  <a
                    href={`tel:+91${customer.phone}`}
                    aria-label={`Call ${customer.name}`}
                    className="grid size-12 shrink-0 place-items-center rounded-full border border-[#8793aa]"
                  >
                    <Phone size={20} aria-hidden="true" />
                  </a>
                </div>
                <Status customer={customer} />
                <Details customer={customer} />

                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button className={needsReminder(customer) ? '' : 'col-span-2'} onClick={() => setOpen('pay')}>
                    Record payment
                  </Button>
                  {needsReminder(customer) && <ReminderButton customer={customer} />}
                  {customer.pay_token && customer.status === 'active' && (
                    <Button variant="outline" className="col-span-2" onClick={() => setOpen('link')}>
                      UPI payment link
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => setOpen('edit')}>
                    Edit
                  </Button>
                  <Button variant="danger" onClick={() => setOpen('delete')}>
                    Delete
                  </Button>
                </div>
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-xl font-semibold">Payments</h2>
              <LoadState state={payments} isEmpty={payments.data?.items.length === 0} empty={<p>No payments yet.</p>}>
                {payments.data && (
                  <>
                    <PaymentList payments={payments.data.items} onChanged={refresh} />
                    <Pager data={payments.data} onPage={setPaymentPage} />
                  </>
                )}
              </LoadState>
            </section>

            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Complaints</h2>
                <Button variant="outline" onClick={() => setOpen('complaint')}>
                  Add complaint
                </Button>
              </div>
              <LoadState
                state={complaints}
                isEmpty={complaints.data?.items.length === 0}
                empty={<p>No complaints from this customer.</p>}
              >
                {complaints.data && (
                  <>
                    <ComplaintList complaints={complaints.data.items} onChanged={refresh} />
                    <Pager data={complaints.data} onPage={setComplaintPage} />
                  </>
                )}
              </LoadState>
            </section>
          </div>
        )}
      </LoadState>

      {open === 'pay' && <PaymentForm customer={customer} onClose={close} onSaved={refresh} />}
      {open === 'edit' && <CustomerForm customer={customer} onClose={close} onSaved={refresh} />}
      {open === 'complaint' && <ComplaintForm customer={customer} onClose={close} onSaved={refresh} />}
      {open === 'link' && (
        <ShareLink
          title="UPI payment link"
          text={`This link shows ${customer.name}'s bill. Send it only to them.`}
          link={payPageLink(customer)}
          phone={customer.phone}
          message={(link) =>
            `Namaste ${customer.name} ji,\n\nApna WiFi bill dekhne aur UPI se pay karne ke liye:\n${link}\n\nDhanyavaad,\n${BUSINESS_NAME}`
          }
          onClose={close}
        />
      )}
      {open === 'delete' && (
        <ConfirmSheet
          title="Delete customer?"
          text={`${customer.name} will be removed from your list. Their old payments stay in your records.`}
          action="Delete customer"
          busy={remove.busy}
          error={remove.message}
          onConfirm={remove.submit}
          onClose={close}
        />
      )}
    </>
  );
}

function Status({ customer }) {
  if (customer.status === 'inactive') return <p className="mt-1 font-medium text-brown">Inactive</p>;
  const days = customer.days_until_due;
  const color = days < 0 ? 'text-orange' : days <= 3 ? 'text-blue' : 'text-green';
  return (
    <p className={`mt-1 font-medium ${color}`}>
      {dueText(days)}
      {days <= 0 && `, ${formatMoney(customer.amount_due)} pending`}
    </p>
  );
}

function Details({ customer }) {
  const rows = [
    ['Phone', formatPhone(customer.phone)],
    ['Address', customer.address || 'Not added'],
    ['Plan', `${customer.plan?.name}, ${customer.plan?.speed_mbps} Mbps`],
    ['Monthly price', formatMoney(customer.monthly_price)],
    ['Next due date', formatDate(customer.next_due_date)],
    ['Connected on', formatDate(customer.start_date)],
  ];
  return (
    <dl className="mt-4 divide-y divide-line border-y border-line">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 py-2">
          <dt className="shrink-0 text-soft">{label}</dt>
          <dd className="min-w-0 text-right font-medium break-words whitespace-pre-line">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
