import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useApi } from '../api/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { addMonths, formatMoney, today } from '../utils/format.js';
import { Button, Field, FormError, Sheet } from './ui.jsx';
import { useSubmit } from './useSubmit.js';

function startValues(customer) {
  if (customer) {
    const { name, phone, address, plan_id, monthly_price, start_date, next_due_date, status } = customer;
    return { name, phone, address, plan_id, monthly_price, start_date, next_due_date, status };
  }
  return {
    name: '',
    phone: '',
    address: '',
    plan_id: '',
    monthly_price: '',
    start_date: today(),
    next_due_date: addMonths(today(), 1),
    status: 'active',
  };
}

// Adds a new customer, or edits the given one.
export function CustomerForm({ customer, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => startValues(customer));
  const { data: plans, error: plansError } = useApi('/plans');

  const { submit, busy, fields, message } = useSubmit(async () => {
    if (customer) await api.put(`/customers/${customer.id}`, form);
    else await api.post('/customers', form);
    toast(customer ? 'Customer saved' : 'Customer added');
    onSaved();
  });

  const change = (name) => (event) => setForm((old) => ({ ...old, [name]: event.target.value }));

  function changePlan(event) {
    const plan = plans.find((p) => p.id === event.target.value);
    setForm((old) => ({
      ...old,
      plan_id: event.target.value,
      monthly_price: plan?.monthly_price ?? old.monthly_price,
    }));
  }

  function changeStart(event) {
    const start = event.target.value;
    // For a new customer, suggest the first due date one month later.
    setForm((old) => ({
      ...old,
      start_date: start,
      next_due_date: !customer && start ? addMonths(start, 1) : old.next_due_date,
    }));
  }

  // A retired plan is not in the list, so show the customer's current one as well.
  const currentMissing = customer && plans && !plans.some((p) => p.id === customer.plan_id);

  return (
    <Sheet title={customer ? 'Edit customer' : 'Add customer'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" error={fields.name}>
          {(props) => <input {...props} autoComplete="off" value={form.name} onChange={change('name')} />}
        </Field>
        <Field label="Mobile number" error={fields.phone} hint="Used for WhatsApp reminders.">
          {(props) => (
            <input {...props} type="tel" inputMode="tel" autoComplete="off" value={form.phone} onChange={change('phone')} />
          )}
        </Field>
        <Field label="Address" error={fields.address}>
          {(props) => <textarea {...props} rows={2} value={form.address} onChange={change('address')} />}
        </Field>

        <Field label="Plan" error={fields.plan_id && 'Choose a plan.'}>
          {(props) => (
            <select {...props} value={form.plan_id} onChange={changePlan} disabled={!plans}>
              <option value="">{plans ? 'Choose a plan' : 'Loading plans…'}</option>
              {currentMissing && <option value={customer.plan_id}>{customer.plan?.name} (old plan)</option>}
              {plans?.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}, {formatMoney(plan.monthly_price)}
                </option>
              ))}
            </select>
          )}
        </Field>
        <FormError message={plansError?.message} />
        {plans?.length === 0 && (
          <p>
            You have no plans yet.{' '}
            <Link to="/plans" className="font-semibold text-blue underline">
              Add a plan first
            </Link>
          </p>
        )}

        <Field
          label="Monthly price (₹)"
          error={fields.monthly_price}
          hint="Filled from the plan. Change it for a special rate."
        >
          {(props) => (
            <input
              {...props}
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              value={form.monthly_price}
              onChange={change('monthly_price')}
            />
          )}
        </Field>
        <Field label="Connection start date" error={fields.start_date}>
          {(props) => <input {...props} type="date" value={form.start_date} onChange={changeStart} />}
        </Field>
        <Field
          label="Next due date"
          error={fields.next_due_date}
          hint={customer ? undefined : 'If the first month is not paid yet, set this to the start date.'}
        >
          {(props) => (
            <input
              {...props}
              type="date"
              min={form.start_date}
              value={form.next_due_date}
              onChange={change('next_due_date')}
            />
          )}
        </Field>
        <Field label="Status" error={fields.status} hint="Inactive customers do not appear in the due list.">
          {(props) => (
            <select {...props} value={form.status} onChange={change('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          )}
        </Field>

        <FormError message={message} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Saving…' : customer ? 'Save customer' : 'Add customer'}
        </Button>
      </form>
    </Sheet>
  );
}
