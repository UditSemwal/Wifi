import { useState } from 'react';
import { formatDay } from '../utils/format.js';
import { COMPLAINT_STATUS, ComplaintForm } from './ComplaintForm.jsx';
import { Button } from './ui.jsx';
import { Wire } from './Wire.jsx';

const TEXT_COLOR = { orange: 'text-orange', blue: 'text-blue', green: 'text-green' };

export function ComplaintList({ complaints, showCustomer, onChanged }) {
  const [editing, setEditing] = useState(null);

  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
        {complaints.map((complaint) => {
          const status = COMPLAINT_STATUS[complaint.status];
          return (
            <li key={complaint.id} className="flex">
              <Wire color={`var(--color-${status.color})`} striped={complaint.status === 'in_progress'} />
              <div className="flex min-w-0 flex-1 items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  {showCustomer && (
                    <p className="text-lg font-semibold break-words">
                      {complaint.customer?.name}{' '}
                      <a href={`tel:+91${complaint.customer?.phone}`} className="ml-1 text-base font-medium text-blue underline">
                        Call
                      </a>
                    </p>
                  )}
                  <p className="break-words whitespace-pre-line">{complaint.description}</p>
                  {complaint.notes && (
                    <p className="mt-1 break-words whitespace-pre-line text-soft">Notes: {complaint.notes}</p>
                  )}
                  <p className="mt-1 text-[15px] text-soft">
                    <span className={`font-semibold ${TEXT_COLOR[status.color]}`}>{status.label}</span>
                    {complaint.resolved_at
                      ? ` on ${formatDay(complaint.resolved_at)}`
                      : `, added ${formatDay(complaint.created_at)}`}
                  </p>
                </div>
                <Button variant="outline" onClick={() => setEditing(complaint)}>
                  Update
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      {editing && (
        <ComplaintForm
          complaint={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </>
  );
}
