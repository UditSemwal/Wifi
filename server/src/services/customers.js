import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';
import { AppError, unwrap } from '../utils/errors.js';
import { dayOfMonth, withDueInfo } from '../utils/dates.js';
import { PAGE_SIZE, pageRange, readAll } from '../utils/paging.js';

export const CUSTOMER_FIELDS =
  'id,name,phone,address,plan_id,monthly_price,start_date,next_due_date,billing_day,status,created_at,pay_token,plan:plans(name,speed_mbps)';

// Adds what is due. The payment link is sent only when UPI is set up.
export function forOwner(customer, today) {
  const { pay_token, ...rest } = withDueInfo(customer, today);
  return env.UPI_ID ? { ...rest, pay_token } : rest;
}

// Search text goes inside a filter string, so keep only letters (any language),
// numbers, spaces, dots and hyphens.
function searchFilter(search) {
  const name = search.replace(/[^\p{L}\p{M}\p{N} .-]/gu, ' ').trim();
  const digits = search.replace(/^\s*\+91/, '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const parts = [];
  if (name) parts.push(`name.ilike."%${name}%"`);
  if (digits) parts.push(`phone.ilike."%${digits}%"`);
  return parts.join(',');
}

export async function listCustomers({ search, status, page }) {
  let query = supabase
    .from('customers')
    .select(CUSTOMER_FIELDS, { count: 'exact' })
    .is('deleted_at', null);
  if (status) query = query.eq('status', status);
  if (search) {
    const filter = searchFilter(search);
    if (!filter) return { items: [], total: 0, page, page_size: PAGE_SIZE };
    query = query.or(filter);
  }

  const result = await query.order('name').order('id').range(...pageRange(page));
  // Supabase answers with an error when the page is past the last row.
  if (result.error?.code === 'PGRST103') return { items: [], total: 0, page, page_size: PAGE_SIZE };
  const items = unwrap(result).map((c) => forOwner(c));
  return { items, total: result.count, page, page_size: PAGE_SIZE };
}

export async function getCustomer(id) {
  const customer = unwrap(
    await supabase
      .from('customers')
      .select(CUSTOMER_FIELDS)
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle(),
  );
  if (!customer) throw new AppError(404, 'Customer not found. They may have been deleted.');
  return forOwner(customer);
}

// A retired plan can stay on an old customer but cannot be newly chosen.
async function checkPlan(planId) {
  const plan = unwrap(
    await supabase.from('plans').select('id,is_active').eq('id', planId).maybeSingle(),
  );
  if (!plan?.is_active) {
    throw new AppError(400, 'Choose a plan from the list.', { plan_id: 'Choose a plan from the list.' });
  }
}

export async function createCustomer(input) {
  await checkPlan(input.plan_id);
  return forOwner(
    unwrap(
      await supabase
        .from('customers')
        .insert({ ...input, billing_day: dayOfMonth(input.next_due_date) })
        .select(CUSTOMER_FIELDS)
        .single(),
    ),
  );
}

export async function updateCustomer(id, input) {
  const current = await getCustomer(id);
  if (input.plan_id !== current.plan_id) await checkPlan(input.plan_id);

  // Keep the original billing day unless the owner really changed the date.
  // Otherwise a 31st customer edited in February would become a 28th customer.
  const changes = { ...input };
  if (input.next_due_date !== current.next_due_date) {
    changes.billing_day = dayOfMonth(input.next_due_date);
  }

  return forOwner(
    unwrap(
      await supabase
        .from('customers')
        .update(changes)
        .eq('id', id)
        .is('deleted_at', null)
        .select(CUSTOMER_FIELDS)
        .single(),
    ),
  );
}

// Hides the customer but keeps their payment history for the accounts.
export async function deleteCustomer(id) {
  unwrap(
    await supabase
      .from('customers')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)
      .is('deleted_at', null)
      .select('id')
      .single(),
  );
  // Nothing should wait for a customer who is gone.
  unwrap(
    await supabase
      .from('payment_claims')
      .update({ status: 'rejected', decided_at: new Date().toISOString() })
      .eq('customer_id', id)
      .eq('status', 'pending'),
  );
}

export function allCustomers() {
  return readAll(async (from, to) =>
    unwrap(
      await supabase
        .from('customers')
        .select(CUSTOMER_FIELDS)
        .is('deleted_at', null)
        .order('name')
        .order('id')
        .range(from, to),
    ),
  );
}
