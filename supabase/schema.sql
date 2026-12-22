-- NetBill schema. Run once in Supabase > SQL Editor.

create table public.plans (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 1 and 80),
  speed_mbps    integer not null check (speed_mbps > 0),
  monthly_price numeric(10,2) not null check (monthly_price > 0),
  is_active     boolean not null default true,   -- false = retired plan
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.customers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 1 and 120),
  phone         text not null check (phone ~ '^[6-9][0-9]{9}$'),  -- without +91
  address       text not null default '',
  plan_id       uuid not null references public.plans(id) on delete restrict,
  monthly_price numeric(10,2) not null check (monthly_price > 0), -- agreed price
  start_date    date not null,
  next_due_date date not null,
  billing_day   smallint not null check (billing_day between 1 and 31),
  status        text not null default 'active' check (status in ('active','inactive')),
  deleted_at    timestamptz,                     -- hidden, payment history kept
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (next_due_date >= start_date)
);

create table public.payments (
  id                uuid primary key default gen_random_uuid(),
  request_id        uuid not null unique,        -- blocks double-tap duplicates
  customer_id       uuid not null references public.customers(id) on delete restrict,
  amount            numeric(10,2) not null check (amount > 0),
  months            smallint not null default 1 check (months between 1 and 12),
  paid_on           date not null,
  mode              text not null check (mode in ('cash','upi')),
  previous_due_date date not null,
  new_due_date      date not null,
  created_at        timestamptz not null default now()
);

create table public.complaints (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  description text not null check (length(trim(description)) between 1 and 1000),
  status      text not null default 'open' check (status in ('open','in_progress','resolved')),
  notes       text not null default '',
  resolved_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Indexes
create unique index plans_active_name_key on public.plans (lower(name)) where is_active;
create index customers_due_idx      on public.customers (next_due_date)
  where status = 'active' and deleted_at is null;
create index customers_plan_idx     on public.customers (plan_id);
create index customers_phone_idx    on public.customers (phone);
create index payments_customer_idx  on public.payments (customer_id, paid_on desc);
create index payments_paid_on_idx   on public.payments (paid_on desc);
create index complaints_customer_idx on public.complaints (customer_id);
create index complaints_status_idx  on public.complaints (status, created_at desc);

-- Keep updated_at correct
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger plans_updated before update on public.plans
  for each row execute function public.set_updated_at();
create trigger customers_updated before update on public.customers
  for each row execute function public.set_updated_at();
create trigger complaints_updated before update on public.complaints
  for each row execute function public.set_updated_at();

-- Save a payment and move the due date in one transaction.
-- p_months is normally 1; use more when a customer pays several months together.
create function public.record_payment(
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
create function public.undo_payment(p_payment_id uuid) returns void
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
create function public.dashboard_summary(p_today date) returns json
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

-- Security: only the Express server (service role) can touch the data.
alter table public.plans      enable row level security;
alter table public.customers  enable row level security;
alter table public.payments   enable row level security;
alter table public.complaints enable row level security;

revoke all on public.plans, public.customers, public.payments, public.complaints
  from anon, authenticated;
grant select, insert, update, delete
  on public.plans, public.customers, public.payments, public.complaints to service_role;

revoke execute on function public.record_payment(uuid, uuid, numeric, date, text, integer)
  from public, anon, authenticated;
grant execute on function public.record_payment(uuid, uuid, numeric, date, text, integer)
  to service_role;

revoke execute on function public.undo_payment(uuid) from public, anon, authenticated;
grant execute on function public.undo_payment(uuid) to service_role;

revoke execute on function public.dashboard_summary(date) from public, anon, authenticated;
grant execute on function public.dashboard_summary(date) to service_role;
