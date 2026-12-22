import { useState } from 'react';
import { Link2, Plus } from 'lucide-react';
import { useApi } from '../api/useApi.js';
import { ComplaintForm } from '../components/ComplaintForm.jsx';
import { ComplaintLink } from '../components/ComplaintLink.jsx';
import { ComplaintList } from '../components/ComplaintList.jsx';
import { Button, Filters, LoadState, PageHeader, Pager } from '../components/ui.jsx';

const FILTERS = [
  ['', 'All'],
  ['open', 'Open'],
  ['in_progress', 'In progress'],
  ['resolved', 'Resolved'],
];

export function Complaints() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const state = useApi('/complaints', { status, page });

  return (
    <>
      <PageHeader title="Complaints">
        <Button variant="outline" onClick={() => setSharing(true)}>
          <Link2 size={20} aria-hidden="true" />
          Link
          <span className="sr-only">for customers</span>
        </Button>
        <Button onClick={() => setAdding(true)}>
          <Plus size={20} aria-hidden="true" />
          Add
          <span className="sr-only">complaint</span>
        </Button>
      </PageHeader>
      <div className="mb-4">
        <Filters
          label="Status"
          options={FILTERS}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>

      <LoadState
        state={state}
        isEmpty={state.data?.items.length === 0}
        empty={<p>{status ? 'No complaints with this status.' : 'No complaints yet.'}</p>}
      >
        {state.data && (
          <>
            <ComplaintList complaints={state.data.items} showCustomer onChanged={state.reload} />
            <Pager data={state.data} onPage={setPage} />
          </>
        )}
      </LoadState>

      {sharing && <ComplaintLink onClose={() => setSharing(false)} />}
      {adding && (
        <ComplaintForm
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
