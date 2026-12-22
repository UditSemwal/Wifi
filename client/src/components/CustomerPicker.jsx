import { useState } from 'react';
import { useApi, useDebounced } from '../api/useApi.js';
import { formatPhone } from '../utils/format.js';
import { Field } from './ui.jsx';

// Search box used to choose a customer for a payment or complaint.
export function CustomerPicker({ value, onChange, error }) {
  const [text, setText] = useState('');
  const search = useDebounced(text.trim());
  const { data, error: loadError } = useApi('/customers', { search });

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md bg-ground px-3 py-2">
        <div className="min-w-0">
          <p className="font-semibold break-words">{value.name}</p>
          <p className="text-soft">{formatPhone(value.phone)}</p>
        </div>
        <button type="button" onClick={() => onChange(null)} className="min-h-11 px-2 font-semibold text-blue underline">
          Change
        </button>
      </div>
    );
  }

  return (
    <div>
      <Field label="Customer" error={error || loadError?.message}>
        {(props) => (
          <input
            {...props}
            type="search"
            autoComplete="off"
            placeholder="Search name or phone"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
      </Field>
      <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded-md border border-line">
        {data?.items.map((customer) => (
          <li key={customer.id}>
            <button
              type="button"
              onClick={() => onChange(customer)}
              className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-ground"
            >
              <span className="min-w-0 font-medium break-words">{customer.name}</span>
              <span className="shrink-0 text-soft">{formatPhone(customer.phone)}</span>
            </button>
          </li>
        ))}
        {data?.items.length === 0 && (
          <li className="px-3 py-3 text-soft">
            {search ? 'No customer matches this search.' : 'Add a customer first, from the Customers page.'}
          </li>
        )}
      </ul>
    </div>
  );
}
