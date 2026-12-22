import { supabase } from '../config/supabase.js';
import { unwrap } from '../utils/errors.js';
import { PAGE_SIZE, pageRange, readAll } from '../utils/paging.js';

const FIELDS =
  'id,customer_id,amount,months,paid_on,mode,previous_due_date,new_due_date,created_at,customer:customers(name,phone)';

function filtered({ customer_id, from, to }, options) {
  let query = supabase.from('payments').select(FIELDS, options);
  if (customer_id) query = query.eq('customer_id', customer_id);
  if (from) query = query.gte('paid_on', from);
  if (to) query = query.lte('paid_on', to);
  return query
    .order('paid_on', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id');
}

export async function listPayments({ page, ...filters }) {
  const result = await filtered(filters, { count: 'exact' }).range(...pageRange(page));
  if (result.error?.code === 'PGRST103') return { items: [], total: 0, page, page_size: PAGE_SIZE };
  return { items: unwrap(result), total: result.count, page, page_size: PAGE_SIZE };
}

// The database function saves the payment and moves the due date together.
export async function recordPayment(input) {
  return unwrap(
    await supabase.rpc('record_payment', {
      p_request_id: input.request_id,
      p_customer_id: input.customer_id,
      p_amount: input.amount,
      p_paid_on: input.paid_on,
      p_mode: input.mode,
      p_months: input.months,
    }),
  );
}

export async function undoPayment(id) {
  unwrap(await supabase.rpc('undo_payment', { p_payment_id: id }));
}

export function allPayments(filters) {
  return readAll(async (from, to) => unwrap(await filtered(filters).range(from, to)));
}
