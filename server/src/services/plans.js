import { supabase } from '../config/supabase.js';
import { AppError, unwrap } from '../utils/errors.js';

const FIELDS = 'id,name,speed_mbps,monthly_price,is_active';

// Turns the "duplicate name" database error into a helpful message.
function unwrapPlan(result) {
  if (result.error?.code === '23505') {
    const message = 'A plan with this name already exists.';
    throw new AppError(409, message, { name: message });
  }
  return unwrap(result);
}

export async function listPlans() {
  return unwrap(
    await supabase.from('plans').select(FIELDS).eq('is_active', true).order('monthly_price').order('name'),
  );
}

export async function createPlan(input) {
  return unwrapPlan(await supabase.from('plans').insert(input).select(FIELDS).single());
}

export async function updatePlan(id, input) {
  return unwrapPlan(
    await supabase.from('plans').update(input).eq('id', id).eq('is_active', true).select(FIELDS).single(),
  );
}

export async function deletePlan(id) {
  const used = await supabase
    .from('customers')
    .select('id', { count: 'exact' })
    .eq('plan_id', id)
    .is('deleted_at', null)
    .limit(1);
  unwrap(used);
  if (used.count > 0) {
    throw new AppError(
      409,
      `${used.count} customer${used.count === 1 ? ' uses' : 's use'} this plan. Move them to another plan first.`,
    );
  }

  const result = await supabase.from('plans').delete().eq('id', id).select('id').single();
  // Only deleted customers still point to it: retire the plan instead.
  if (['23503', '23001'].includes(result.error?.code)) {
    unwrap(await supabase.from('plans').update({ is_active: false }).eq('id', id).select('id').single());
    return;
  }
  unwrap(result);
}
