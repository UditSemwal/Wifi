import { supabase } from '../config/supabase.js';
import { AppError, unwrap } from '../utils/errors.js';
import { PAGE_SIZE, pageRange } from '../utils/paging.js';
import { getCustomer } from './customers.js';

const FIELDS =
  'id,customer_id,description,status,notes,resolved_at,created_at,customer:customers(name,phone)';

export async function listComplaints({ status, customer_id, page }) {
  let query = supabase.from('complaints').select(FIELDS, { count: 'exact' });
  if (status) query = query.eq('status', status);
  if (customer_id) query = query.eq('customer_id', customer_id);

  const result = await query
    .order('created_at', { ascending: false })
    .order('id')
    .range(...pageRange(page));
  if (result.error?.code === 'PGRST103') return { items: [], total: 0, page, page_size: PAGE_SIZE };
  return { items: unwrap(result), total: result.count, page, page_size: PAGE_SIZE };
}

export async function createComplaint(input) {
  await getCustomer(input.customer_id); // Throws 404 for a deleted customer.
  return unwrap(await supabase.from('complaints').insert(input).select(FIELDS).single());
}

export async function updateComplaint(id, input) {
  const current = unwrap(
    await supabase.from('complaints').select('resolved_at').eq('id', id).single(),
  );
  // Keep the first resolved time; clear it when the complaint is reopened.
  const resolved_at =
    input.status === 'resolved' ? (current.resolved_at ?? new Date().toISOString()) : null;

  return unwrap(
    await supabase.from('complaints').update({ ...input, resolved_at }).eq('id', id).select(FIELDS).single(),
  );
}

const MAX_UNRESOLVED = 5;

// A complaint sent by a customer from the public page. Nothing is returned:
// the page must not reveal whether a number belongs to a customer.
export async function createPublicComplaint({ phone, description }) {
  // A family can share one number. Prefer the active connection.
  const matches = unwrap(
    await supabase
      .from('customers')
      .select('id,name')
      .eq('phone', phone)
      .is('deleted_at', null)
      .order('status')
      .order('created_at')
      .limit(10),
  );
  if (matches.length === 0) return;

  const [customer] = matches;
  const unresolved = await supabase
    .from('complaints')
    .select('id', { count: 'exact' })
    .eq('customer_id', customer.id)
    .in('status', ['open', 'in_progress'])
    .limit(1);
  unwrap(unresolved);
  if (unresolved.count >= MAX_UNRESOLVED) {
    throw new AppError(429, 'Is number se kaafi complaints pehle se open hain. Kripya humein call karein.');
  }

  let notes = 'Sent from the customer link. Call to confirm.';
  if (matches.length > 1) {
    notes += ` This number is saved for: ${matches.map((c) => c.name).join(', ')}.`;
  }
  unwrap(await supabase.from('complaints').insert({ customer_id: customer.id, description, notes }));
}
