import { useState } from 'react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { CustomerPicker } from './CustomerPicker.jsx';
import { Button, Field, FormError, Sheet } from './ui.jsx';
import { useSubmit } from './useSubmit.js';

export const COMPLAINT_STATUS = {
  open: { label: 'Open', color: 'orange' },
  in_progress: { label: 'In progress', color: 'blue' },
  resolved: { label: 'Resolved', color: 'green' },
};

// Adds a complaint, or updates the given one.
export function ComplaintForm({ complaint, customer: initial = null, onClose, onSaved }) {
  const toast = useToast();
  const [customer, setCustomer] = useState(initial);
  const [description, setDescription] = useState(complaint?.description ?? '');
  const [status, setStatus] = useState(complaint?.status ?? 'open');
  const [notes, setNotes] = useState(complaint?.notes ?? '');

  const { submit, busy, fields, message } = useSubmit(async () => {
    if (complaint) await api.put(`/complaints/${complaint.id}`, { description, status, notes });
    else await api.post('/complaints', { customer_id: customer?.id, description, notes });
    toast(complaint ? 'Complaint saved' : 'Complaint added');
    onSaved();
  });

  return (
    <Sheet title={complaint ? 'Update complaint' : 'Add complaint'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {complaint ? (
          <p className="text-lg font-semibold">{complaint.customer?.name}</p>
        ) : (
          <CustomerPicker value={customer} onChange={setCustomer} error={fields.customer_id && 'Choose a customer.'} />
        )}
        {complaint && (
          <Field label="Status" error={fields.status}>
            {(props) => (
              <select {...props} value={status} onChange={(e) => setStatus(e.target.value)}>
                {Object.entries(COMPLAINT_STATUS).map(([value, { label }]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label="What is the problem?" error={fields.description}>
          {(props) => (
            <textarea {...props} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          )}
        </Field>
        <Field label="Notes" error={fields.notes} hint="For example: who will visit, or what was fixed.">
          {(props) => <textarea {...props} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />}
        </Field>
        <FormError message={message} />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Saving…' : complaint ? 'Save complaint' : 'Add complaint'}
        </Button>
      </form>
    </Sheet>
  );
}
