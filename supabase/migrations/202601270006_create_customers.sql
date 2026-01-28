-- Create customers table
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_user_id_key unique (user_id)
);

-- Enable RLS
alter table public.customers enable row level security;

-- Policies for customers
create policy "Customers can view own profile" on public.customers
  for select to authenticated
  using (user_id = auth.uid());

create policy "Customers can update own profile" on public.customers
  for update to authenticated
  using (user_id = auth.uid());

create policy "Staff can view all customers" on public.customers
  for select to authenticated
  using (public.current_user_role() in ('admin', 'vendedor'));

create policy "Staff can insert customers" on public.customers
  for insert to authenticated
  with check (public.current_user_role() in ('admin', 'vendedor'));

create policy "Staff can update all customers" on public.customers
  for update to authenticated
  using (public.current_user_role() in ('admin', 'vendedor'));

-- Trigger to sync updated_at
create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- Trigger to automatically create customer for new users (sync with profiles logic)
create or replace function public.handle_new_user_customer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.customers (user_id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'Cliente Novo')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_customer
  after insert on auth.users
  for each row execute function public.handle_new_user_customer();

-- Update orders table to reference customers
alter table public.orders 
add column if not exists customer_id uuid references public.customers(id) on delete set null;

-- Add index
create index if not exists orders_customer_id_idx on public.orders(customer_id);
