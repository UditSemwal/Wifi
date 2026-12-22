-- Adds UPI payment links. Run after schema.sql. Safe to run again.
-- It only adds things; no existing data is changed or removed.

begin;

-- The secret part of each customer's own payment link.
alter table public.customers
  add column if not exists pay_token uuid not null default gen_random_uuid();
create unique index if not exists customers_pay_token_key on public.customers (pay_token);

-- "I have paid" messages from customers. They become real payments
-- only after the owner checks the bank and confirms.
create table if not exists public.payment_claims (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  amount      numeric(10,2) not null check (amount > 0),
  months      smallint not null check (months between 1 and 12),
  utr         text not null check (utr ~ '^[0-9]{12}$'),
  status      text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  created_at  timestamptz not null default now(),
  decided_at  timestamptz
);

-- One waiting message per customer, and one UTR can be used only once.
create unique index if not exists payment_claims_one_pending_key
  on public.payment_claims (customer_id) where status = 'pending';
create unique index if not exists payment_claims_utr_key
  on public.payment_claims (utr) where status <> 'rejected';
create index if not exists payment_claims_customer_idx
  on public.payment_claims (customer_id, created_at desc);

-- Turns a claim into a payment. The claim's ID is also the payment's request ID,
-- so confirming twice can never record two payments.
create or replace function public.confirm_claim(p_claim_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  claim public.payment_claims;
begin
  select * into claim from public.payment_claims where id = p_claim_id for update;
  if not found then
    raise exception 'CLAIM_NOT_FOUND';
  end if;
  if claim.status = 'confirmed' then
    return;
  end if;
  if claim.status = 'rejected' then
    raise exception 'CLAIM_REJECTED';
  end if;

  perform public.record_payment(
    claim.id, claim.customer_id, claim.amount,
    (claim.created_at at time zone 'Asia/Kolkata')::date, 'upi', claim.months::integer
  );
  update public.payment_claims
    set status = 'confirmed', decided_at = now() where id = claim.id;
end $$;

-- Only the Express server (service role) can use these.
alter table public.payment_claims enable row level security;
revoke all on public.payment_claims from anon, authenticated;
grant select, insert, update, delete on public.payment_claims to service_role;
revoke execute on function public.confirm_claim(uuid) from public, anon, authenticated;
grant execute on function public.confirm_claim(uuid) to service_role;

commit;

-- Tell the Supabase API about the changes straight away.
notify pgrst, 'reload schema';
