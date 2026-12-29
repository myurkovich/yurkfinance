-- ============================================================
-- YurkFinance (by YurkWorks) - Supabase Schema & Starter Seed
-- Paste this entire file into Supabase -> SQL Editor -> Run
-- ============================================================

create extension if not exists pgcrypto;

-- 1. Household profiles (Matthew & Abby; PINs stored as salted SHA-256 hashes)
create table if not exists public.yf_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  display_name text not null,
  avatar_color text not null default '#0F2547',
  pin_hash text,
  created_at timestamptz not null default now()
);

-- 2. Customizable Expense & Income categories (with monthly budgets on expenses)
create table if not exists public.yf_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('expense', 'income')),
  monthly_budget numeric not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_yf_categories_type
  on public.yf_categories(type, sort_order);

-- 3. Optional "Paid From" accounts / cards
create table if not exists public.yf_accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Shared household transactions (expenses & income)
create table if not exists public.yf_transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('expense', 'income')),
  amount numeric not null check (amount >= 0),
  category_name text not null,
  account_name text,
  date date not null default current_date,
  note text,
  added_by text not null,
  recurring_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_yf_transactions_date
  on public.yf_transactions(date desc);

-- 5. Recurring bills & income templates (1-tap log each month)
create table if not exists public.yf_recurring (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('expense', 'income')),
  title text not null,
  amount numeric not null check (amount >= 0),
  category_name text not null,
  account_name text,
  day_of_month integer not null default 1 check (day_of_month between 1 and 31),
  frequency text not null default 'Monthly',
  created_at timestamptz not null default now()
);

-- 6. Savings goals
create table if not exists public.yf_savings_goals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  target_amount numeric not null check (target_amount > 0),
  current_amount numeric not null default 0 check (current_amount >= 0),
  target_date date,
  notes text,
  created_at timestamptz not null default now()
);

-- 7. Savings goal contribution history
create table if not exists public.yf_goal_contributions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.yf_savings_goals(id) on delete cascade,
  amount numeric not null,
  date date not null default current_date,
  note text,
  added_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_yf_goal_contributions_goal
  on public.yf_goal_contributions(goal_id, date desc);

-- ============================================================
-- Row Level Security & Explicit Grants (works with sb_publishable_ keys)
-- ============================================================
alter table public.yf_profiles enable row level security;
alter table public.yf_categories enable row level security;
alter table public.yf_accounts enable row level security;
alter table public.yf_transactions enable row level security;
alter table public.yf_recurring enable row level security;
alter table public.yf_savings_goals enable row level security;
alter table public.yf_goal_contributions enable row level security;

drop policy if exists "YurkFinance full access profiles" on public.yf_profiles;
create policy "YurkFinance full access profiles" on public.yf_profiles
  for all using (true) with check (true);

drop policy if exists "YurkFinance full access categories" on public.yf_categories;
create policy "YurkFinance full access categories" on public.yf_categories
  for all using (true) with check (true);

drop policy if exists "YurkFinance full access accounts" on public.yf_accounts;
create policy "YurkFinance full access accounts" on public.yf_accounts
  for all using (true) with check (true);

drop policy if exists "YurkFinance full access transactions" on public.yf_transactions;
create policy "YurkFinance full access transactions" on public.yf_transactions
  for all using (true) with check (true);

drop policy if exists "YurkFinance full access recurring" on public.yf_recurring;
create policy "YurkFinance full access recurring" on public.yf_recurring
  for all using (true) with check (true);

drop policy if exists "YurkFinance full access savings_goals" on public.yf_savings_goals;
create policy "YurkFinance full access savings_goals" on public.yf_savings_goals
  for all using (true) with check (true);

drop policy if exists "YurkFinance full access goal_contributions" on public.yf_goal_contributions;
create policy "YurkFinance full access goal_contributions" on public.yf_goal_contributions
  for all using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table
  public.yf_profiles,
  public.yf_categories,
  public.yf_accounts,
  public.yf_transactions,
  public.yf_recurring,
  public.yf_savings_goals,
  public.yf_goal_contributions
to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ============================================================
-- Starter Seed (only inserts if tables are empty)
-- ============================================================
insert into public.yf_profiles (slug, display_name, avatar_color, pin_hash)
values
  ('matthew', 'Matthew', '#0F2547', null),
  ('abby', 'Abby', '#15803D', null)
on conflict (slug) do nothing;

insert into public.yf_accounts (name, sort_order)
values
  ('Checking', 0),
  ('Credit Card', 1),
  ('Debit Card', 2),
  ('Savings', 3),
  ('Cash', 4)
on conflict (name) do nothing;

do $$
begin
  if not exists (select 1 from public.yf_categories limit 1) then
    insert into public.yf_categories (name, type, monthly_budget, sort_order) values
      -- Expense Categories
      ('Housing & Mortgage', 'expense', 2000, 0),
      ('Groceries', 'expense', 650, 1),
      ('Utilities & Internet', 'expense', 300, 2),
      ('Dining Out', 'expense', 250, 3),
      ('Gas & Auto', 'expense', 250, 4),
      ('Baby & Family', 'expense', 300, 5),
      ('Healthcare', 'expense', 150, 6),
      ('Subscriptions', 'expense', 100, 7),
      ('Shopping & Home', 'expense', 250, 8),
      ('Entertainment', 'expense', 150, 9),
      ('Miscellaneous', 'expense', 150, 10),
      -- Income Categories
      ('Paycheck', 'income', 0, 0),
      ('Bonus', 'income', 0, 1),
      ('Side Income', 'income', 0, 2),
      ('Tax Refund', 'income', 0, 3),
      ('Other Income', 'income', 0, 4);
  end if;
end $$;
