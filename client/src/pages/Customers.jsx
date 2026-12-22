import { useState } from 'react';
import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { useApi, useDebounced } from '../api/useApi.js';
import { CustomerForm } from '../components/CustomerForm.jsx';
import { ExportButton } from '../components/ExportButton.jsx';
import { Button, Filters, LoadState, PageHeader, Pager } from '../components/ui.jsx';
import { customerWire, Wire } from '../components/Wire.jsx';
import { dueText, formatMoney, formatPhone } from '../utils/format.js';

const STATUS_FILTERS = [
  ['', 'All'],
  ['active', 'Active'],
  ['inactive', 'Inactive'],
];

export function Customers() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const search = useDebounced(text.trim());
  const state = useApi('/customers', { search, status, page });
  const filtered = search || status;

  return (
    <>
      <PageHeader title="Customers">
        <ExportButton name="customers" />
        <Button onClick={() => setAdding(true)}>
          <Plus size={20} aria-hidden="true" />
          Add
          <span className="sr-only">customer</span>
        </Button>
      </PageHeader>

      <div className="mb-4 space-y-3">
        <input
          type="search"
          aria-label="Search customers"
          placeholder="Search name or phone"
          className="control"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPage(1);
          }}
        />
        <Filters
          label="Status"
          options={STATUS_FILTERS}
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
        empty={
          filtered ? (
            <p>No customer matches. Try another name or number.</p>
          ) : (
            <>
              <p>No customers yet.</p>
              <Button className="mt-4" onClick={() => setAdding(true)}>
                Add your first customer
              </Button>
            </>
          )
        }
      >
        <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
          {state.data?.items.map((customer) => (
            <li key={customer.id}>
              <Link to={`/customers/${customer.id}`} className="flex hover:bg-[#f7f9fc]">
                <Wire {...customerWire(customer)} />
                <span className="flex min-w-0 flex-1 justify-between gap-3 p-4">
                  <span className="min-w-0">
                    <span className="block text-lg font-semibold break-words">{customer.name}</span>
                    <span className="block text-soft">{formatPhone(customer.phone)}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-semibold tabular-nums">{formatMoney(customer.monthly_price)}</span>
                    <span
                      className={`block text-[15px] ${
                        customer.status === 'active' && customer.days_until_due < 0
                          ? 'font-medium text-orange'
                          : 'text-soft'
                      }`}
                    >
                      {customer.status === 'inactive' ? 'Inactive' : dueText(customer.days_until_due)}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {state.data && <Pager data={state.data} onPage={setPage} />}
      </LoadState>

      {adding && (
        <CustomerForm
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
