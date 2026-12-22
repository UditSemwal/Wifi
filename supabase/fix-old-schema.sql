-- Use this ONLY if the first, older schema.sql was run in Supabase.
-- It adds what was missing and keeps all existing data. Safe to run again.
-- A new project needs only schema.sql.

begin;

alter table public.payments
  add column if not exists months smallint not null default 1 check (months between 1 and 12);

-- The old version had no "months" input.
drop function if exists public.record_payment(uuid, uuid, numeric, date, text);

-- Save a payment and move the due date in one transaction.
-- p_months is normally 1; use more when a customer pays several months together.
create or replace function public.record_payment(
  p_request_id uuid, p_customer_id uuid, p_amount numeric, p_paid_on date, p_mode text,
  p_months integer default 1
) returns public.payments
language plpgsql set search_path = '' as $$
declare
  c          public.customers;
  pay        public.payments;
  due_month  date;
  new_due    date;
begin
  -- Lock the customer so two payments cannot run at the same moment.
  select * into c from public.customers
    where id = p_customer_id and deleted_at is null for update;
  if not found then
    raise exception 'CUSTOMER_NOT_FOUND';
  end if;

  -- Same request sent twice: return the first payment, change nothing.
  select * into pay from public.payments where request_id = p_request_id;
  if found then
    return pay;
  end if;

  -- Same billing day in the new month, or that month's last day if it is shorter.
  due_month := (date_trunc('month', c.next_due_date::timestamp) + make_interval(months => p_months))::date;
  new_due := least(
    due_month + (c.billing_day - 1),
    (due_month + interval '1 month' - interval '1 day')::date
  );

  insert into public.payments
    (request_id, customer_id, amount, months, paid_on, mode, previous_due_date, new_due_date)
  values
    (p_request_id, c.id, p_amount, p_months, p_paid_on, p_mode, c.next_due_date, new_due)
  returning * into pay;

  update public.customers set next_due_date = new_due where id = c.id;
  return pay;
end $$;

-- Undo a wrong entry: remove a customer's latest payment and restore the due date.
create or replace function public.undo_payment(p_payment_id uuid) returns void
language plpgsql set search_path = '' as $$
declare
  pay public.payments;
  c   public.customers;
begin
  select * into pay from public.payments where id = p_payment_id;
  if not found then
    raise exception 'PAYMENT_NOT_FOUND';
  end if;

  select * into c from public.customers where id = pay.customer_id for update;

  if exists (
    select 1 from public.payments
    where customer_id = pay.customer_id and created_at > pay.created_at
  ) then
    raise exception 'NOT_LATEST_PAYMENT';
  end if;

  -- The owner changed the due date by hand after this payment: do not guess.
  if c.next_due_date <> pay.new_due_date then
    raise exception 'DUE_DATE_CHANGED';
  end if;

  delete from public.payments where id = pay.id;
  update public.customers set next_due_date = pay.previous_due_date where id = c.id;
end $$;

-- All dashboard numbers in one call. p_today is India's date, sent by the server.
create or replace function public.dashboard_summary(p_today date) returns json
language sql stable set search_path = '' as $$
  with m as (
    select date_trunc('month', p_today::timestamp)::date as first_day,
           (date_trunc('month', p_today::timestamp) + interval '1 month')::date as next_first
  )
  select json_build_object(
    'total_customers',  (select count(*) from public.customers where deleted_at is null),
    'active_customers', (select count(*) from public.customers
                          where deleted_at is null and status = 'active'),
    'paid_this_month',  (select count(distinct p.customer_id) from public.payments p, m
                          where p.paid_on >= m.first_day and p.paid_on < m.next_first),
    'pending_this_month', (select count(*) from public.customers c, m
                          where c.deleted_at is null and c.status = 'active'
                            and c.next_due_date < m.next_first),
    'collected_this_month', (select coalesce(sum(p.amount), 0) from public.payments p, m
                          where p.paid_on >= m.first_day and p.paid_on < m.next_first),
    'collected_total',  (select coalesce(sum(amount), 0) from public.payments),
    'open_complaints',  (select count(*) from public.complaints where status <> 'resolved')
  );
$$;

-- Only the Express server (service role) can run these.
revoke execute on function public.record_payment(uuid, uuid, numeric, date, text, integer)
  from public, anon, authenticated;
grant execute on function public.record_payment(uuid, uuid, numeric, date, text, integer)
  to service_role;

revoke execute on function public.undo_payment(uuid) from public, anon, authenticated;
grant execute on function public.undo_payment(uuid) to service_role;

revoke execute on function public.dashboard_summary(date) from public, anon, authenticated;
grant execute on function public.dashboard_summary(date) to service_role;

commit;

-- Tell the Supabase API about the changes straight away.
notify pgrst, 'reload schema';
