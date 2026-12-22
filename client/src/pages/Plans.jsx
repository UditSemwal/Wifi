import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api/client.js';
import { useApi } from '../api/useApi.js';
import { Button, ConfirmSheet, Field, FormError, LoadState, PageHeader, Sheet } from '../components/ui.jsx';
import { useSubmit } from '../components/useSubmit.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatMoney } from '../utils/format.js';

export function Plans() {
  const toast = useToast();
  const state = useApi('/plans');
  const [editing, setEditing] = useState(null); // A plan, or {} for a new one.
  const [deleting, setDeleting] = useState(null);

  const remove = useSubmit(async () => {
    await api.delete(`/plans/${deleting.id}`);
    toast('Plan deleted');
    setDeleting(null);
    state.reload();
  });

  return (
    <>
      <PageHeader title="Plans">
        <Button onClick={() => setEditing({})}>
          <Plus size={20} aria-hidden="true" />
          Add
          <span className="sr-only">plan</span>
        </Button>
      </PageHeader>

      <LoadState
        state={state}
        isEmpty={state.data?.length === 0}
        empty={
          <>
            <p>No plans yet. Add the plans you sell, then choose one for each customer.</p>
            <Button className="mt-4" onClick={() => setEditing({})}>
              Add your first plan
            </Button>
          </>
        }
      >
        <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
          {state.data?.map((plan) => (
            <li key={plan.id} className="p-4 sm:flex sm:items-center sm:gap-4">
              <div className="flex flex-1 justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-semibold break-words">{plan.name}</p>
                  <p className="text-soft">{plan.speed_mbps} Mbps</p>
                </div>
                <p className="shrink-0 text-right">
                  <span className="text-xl font-semibold tabular-nums">{formatMoney(plan.monthly_price)}</span>
                  <span className="block text-[15px] text-soft">per month</span>
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:mt-0">
                <Button variant="outline" onClick={() => setEditing(plan)}>
                  Edit
                </Button>
                <Button variant="danger" onClick={() => setDeleting(plan)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </LoadState>

      {editing && (
        <PlanForm
          plan={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            state.reload();
          }}
        />
      )}
      {deleting && (
        <ConfirmSheet
          title="Delete plan?"
          text={`"${deleting.name}" will be removed from your plans.`}
          action="Delete plan"
          busy={remove.busy}
          error={remove.message}
          onConfirm={remove.submit}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

function PlanForm({ plan, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: plan?.name ?? '',
    speed_mbps: plan?.speed_mbps ?? '',
    monthly_price: plan?.monthly_price ?? '',
  });
  const change = (name) => (event) => setForm((old) => ({ ...old, [name]: event.target.value }));

  const { submit, busy, fields, message } = useSubmit(async () => {
    if (plan) await api.put(`/plans/${plan.id}`, form);
    else await api.post('/plans', form);
    toast(plan ? 'Plan saved' : 'Plan added');
    onSaved();
  });

  return (
    <Sheet title={plan ? 'Edit plan' : 'Add plan'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Plan name" error={fields.name}>
          {(props) => <input {...props} autoComplete="off" value={form.name} onChange={change('name')} />}
        </Field>
        <Field label="Speed (Mbps)" error={fields.speed_mbps}>
          {(props) => (
            <input {...props} type="number" inputMode="numeric" min="1" value={form.speed_mbps} onChange={change('speed_mbps')} />
          )}
        </Field>
        <Field
          label="Monthly price (₹)"
          error={fields.monthly_price}
          hint={plan ? 'Existing customers keep their current price.' : undefined}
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
        <FormError message={message} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Saving…' : plan ? 'Save plan' : 'Add plan'}
        </Button>
      </form>
    </Sheet>
  );
}
