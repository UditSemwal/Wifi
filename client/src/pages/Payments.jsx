import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApi } from '../api/useApi.js';
import { ExportButton } from '../components/ExportButton.jsx';
import { PaymentForm } from '../components/PaymentForm.jsx';
import { PaymentList } from '../components/PaymentList.jsx';
import { Button, Field, LoadState, PageHeader, Pager } from '../components/ui.jsx';

export function Payments() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const state = useApi('/payments', { from, to, page });

  const changeDate = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Payments">
        <ExportButton name="payments" params={{ from, to }} />
        <Button onClick={() => setAdding(true)}>
          <Plus size={20} aria-hidden="true" />
          Record
          <span className="sr-only">payment</span>
        </Button>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-md">
        <Field label="From">
          {(props) => <input {...props} type="date" max={to || undefined} value={from} onChange={changeDate(setFrom)} />}
        </Field>
        <Field label="To">
          {(props) => <input {...props} type="date" min={from || undefined} value={to} onChange={changeDate(setTo)} />}
        </Field>
      </div>

      <LoadState
        state={state}
        isEmpty={state.data?.items.length === 0}
        empty={
          <p>{from || to ? 'No payments between these dates.' : 'No payments yet. Tap Record to add the first one.'}</p>
        }
      >
        {state.data && (
          <>
            <PaymentList payments={state.data.items} showCustomer onChanged={state.reload} />
            <Pager data={state.data} onPage={setPage} />
          </>
        )}
      </LoadState>

      {adding && (
        <PaymentForm
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            state.reload();
          }}
        />
      )}
    </>
  );
}
