// UPI payment links: the customer pays by UPI and sends the UTR number,
// then the owner checks the bank and confirms or rejects it.
import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';
import { AppError, unwrap } from '../utils/errors.js';
import { withDueInfo } from '../utils/dates.js';

const CLAIM_FIELDS =
  'id,customer_id,amount,months,utr,status,created_at,customer:customers(name,phone,next_due_date)';

export async function listPendingClaims() {
  return unwrap(
    await supabase
      .from('payment_claims')
      .select(CLAIM_FIELDS)
      .eq('status', 'pending')
      .order('created_at')
      .limit(200),
  );
}

export async function confirmClaim(id) {
  unwrap(await supabase.rpc('confirm_claim', { p_claim_id: id }));
}

export async function rejectClaim(id) {
  unwrap(
    await supabase
      .from('payment_claims')
      .update({ status: 'rejected', decided_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'pending')
      .select('id')
      .single(),
  );
}

async function findByToken(token) {
  const customer = unwrap(
    await supabase
      .from('customers')
      .select('id,name,monthly_price,next_due_date,billing_day,status,plan:plans(name,speed_mbps)')
      .eq('pay_token', token)
      .is('deleted_at', null)
      .maybeSingle(),
  );
  if (!customer) throw new AppError(404, 'Ye payment link sahi nahi hai. Naya link maangein.');
  return withDueInfo(customer);
}

// What a customer sees on their own link. No phone, address or IDs.
export async function getPayPage(token) {
  const customer = await findByToken(token);
  const [latest] = unwrap(
    await supabase
      .from('payment_claims')
      .select('amount,utr,status')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })
      .limit(1),
  );
  return {
    name: customer.name,
    plan: customer.plan,
    status: customer.status,
    monthly_price: customer.monthly_price,
    next_due_date: customer.next_due_date,
    days_until_due: customer.days_until_due,
    months_due: customer.months_due,
    amount_due: customer.amount_due,
    latest_claim: latest ?? null,
    upi_id: env.UPI_ID ?? null,
    upi_name: env.UPI_NAME ?? null,
    pay_button: env.UPI_MERCHANT === 'yes',
    owner_whatsapp: env.OWNER_WHATSAPP ?? null,
  };
}

export async function createClaim(token, { months, utr }) {
  const customer = await findByToken(token);
  if (customer.status !== 'active') {
    throw new AppError(409, 'Aapka connection abhi band hai. Kripya humein call karein.');
  }

  const { error } = await supabase.from('payment_claims').insert({
    customer_id: customer.id,
    // The amount always comes from the saved price, never from the browser.
    amount: Math.round(Number(customer.monthly_price) * months * 100) / 100,
    months,
    utr,
  });
  if (error?.code === '23505') {
    throw new AppError(
      409,
      'Ye UTR number pehle bheja ja chuka hai, ya aapki ek payment abhi check ho rahi hai.',
    );
  }
  unwrap({ error });
}
