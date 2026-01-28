-- Create payment_methods table
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Create delivery_types table
create table if not exists public.delivery_types (
  id uuid primary key default gen_random_uuid(),
  name text not null, -- 'retirada', 'delivery', 'mesa'
  label text not null,
  fee numeric(12,2) default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Insert default data
insert into public.payment_methods (name) values 
('Dinheiro'), ('Pix'), ('Cartão de Crédito'), ('Cartão de Débito')
on conflict do nothing;

insert into public.delivery_types (name, label, fee) values 
('retirada', 'Retirada no Balcão', 0),
('delivery', 'Entrega (Delivery)', 5.00),
('mesa', 'Consumo no Local (Mesa)', 0)
on conflict do nothing;

-- Update orders table
alter table public.orders 
add column if not exists payment_method_id uuid references public.payment_methods(id),
add column if not exists delivery_type_id uuid references public.delivery_types(id),
add column if not exists delivery_address text;

-- Enable RLS
alter table public.payment_methods enable row level security;
alter table public.delivery_types enable row level security;

-- Policies for payment_methods and delivery_types (Public read, Admin write)
create policy "Public read payment_methods" on public.payment_methods for select to authenticated, anon using (true);
create policy "Admin all payment_methods" on public.payment_methods for all to authenticated using (public.current_user_role() = 'admin');

create policy "Public read delivery_types" on public.delivery_types for select to authenticated, anon using (true);
create policy "Admin all delivery_types" on public.delivery_types for all to authenticated using (public.current_user_role() = 'admin');
