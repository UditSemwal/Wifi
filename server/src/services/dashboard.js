import { supabase } from '../config/supabase.js';
import { unwrap } from '../utils/errors.js';
import { addDays, todayInIndia } from '../utils/dates.js';
import { listPendingClaims } from './claims.js';
import { CUSTOMER_FIELDS, forOwner } from './customers.js';

const DUE_SOON_DAYS = 3;

export async function getDashboard() {
  const today = todayInIndia();

  const [summary, due, pendingClaims] = await Promise.all([
    supabase.rpc('dashboard_summary', { p_today: today }),
    // Active customers who are overdue or due within the next 3 days.
    supabase
      .from('customers')
      .select(CUSTOMER_FIELDS)
      .is('deleted_at', null)
      .eq('status', 'active')
      .lte('next_due_date', addDays(today, DUE_SOON_DAYS))
      .order('next_due_date')
      .order('name')
      .limit(1000),
    listPendingClaims(),
  ]);

  return {
    today,
    ...unwrap(summary),
    due_customers: unwrap(due).map((c) => forOwner(c, today)),
    pending_claims: pendingClaims,
  };
}
