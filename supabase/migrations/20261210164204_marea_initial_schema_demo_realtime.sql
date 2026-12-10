-- MareaMarket: catálogo, permisos, datos ficticios y Realtime.
-- Aplicar exclusivamente al proyecto mareamarket (vtolulgzwnozoqacyuxp).
-- Todos los precios del seed son de demostración: NO son precios reales de Manta.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  category text not null check (length(btrim(category)) > 0),
  description text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  is_demo boolean not null default false
);

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null check (length(btrim(name)) > 0),
  market text not null,
  location text not null,
  created_at timestamptz not null default now(),
  is_demo boolean not null default false
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  merchant_id uuid not null references public.merchants(id),
  price_per_lb numeric(10,2) not null,
  available boolean not null default true,
  updated_at timestamptz not null default now(),
  is_demo boolean not null default false,
  constraint offers_price_per_lb_positive check (
    price_per_lb > 0 and price_per_lb <> 'NaN'::numeric
  ),
  constraint offers_product_merchant_unique unique (product_id, merchant_id)
);

-- El índice UNIQUE cubre product_id; merchant_id necesita su propio índice.
-- merchants.user_id ya está indexado por su restricción UNIQUE.
create index offers_merchant_id_idx on public.offers (merchant_id);

comment on column public.products.is_demo is 'Si es true, es un producto de demostración.';
comment on column public.merchants.is_demo is 'Si es true, es un comerciante ficticio, sin identidad comercial verificada.';
comment on column public.offers.is_demo is 'Si es true, el precio es ficticio y no representa precios reales de Manta.';
comment on column public.offers.price_per_lb is 'Dólares estadounidenses por libra (USD/lb).';

create function public.set_offer_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_offer_updated_at() from public, anon, authenticated;

create trigger offers_set_updated_at
before update on public.offers
for each row execute function public.set_offer_updated_at();

alter table public.products enable row level security;
alter table public.merchants enable row level security;
alter table public.offers enable row level security;

-- Permisos explícitos para la Data API; RLS no sustituye los GRANT.
revoke all on table public.products, public.merchants, public.offers from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table public.products, public.merchants, public.offers to anon, authenticated;
grant all on table public.products, public.merchants, public.offers to service_role;

-- El navegador no puede crear productos/comerciantes ni vincular user_id.
-- Solo el administrador de Supabase puede asignar un comerciante a un usuario.
grant insert (product_id, merchant_id, price_per_lb, available) on public.offers to authenticated;
grant update (price_per_lb, available) on public.offers to authenticated;
grant delete on public.offers to authenticated;

create policy products_public_read on public.products
for select to anon, authenticated using (true);

create policy merchants_public_read on public.merchants
for select to anon, authenticated using (true);

create policy offers_public_read on public.offers
for select to anon, authenticated using (true);

-- Un comerciante con user_id NULL nunca coincide con auth.uid().
-- Tampoco se admiten sesiones creadas mediante Auth anónimo.
create policy offers_owner_insert on public.offers
for insert to authenticated
with check (
  (select auth.uid()) is not null
  and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (
    select id from public.merchants where user_id = (select auth.uid())
  )
);

create policy offers_owner_update on public.offers
for update to authenticated
using (
  (select auth.uid()) is not null
  and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (
    select id from public.merchants where user_id = (select auth.uid())
  )
)
with check (
  (select auth.uid()) is not null
  and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (
    select id from public.merchants where user_id = (select auth.uid())
  )
);

create policy offers_owner_delete on public.offers
for delete to authenticated
using (
  (select auth.uid()) is not null
  and (select auth.jwt() ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (
    select id from public.merchants where user_id = (select auth.uid())
  )
);

-- Demostración: UUID generados, sin referencias a identificadores fijos.
-- Los nombres y ubicaciones de comerciantes NO identifican negocios reales.
with demo_products as (
  insert into public.products (name, category, description, is_demo)
  values
    ('Atún', 'Pescado', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Camarón', 'Crustáceo', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Dorado', 'Pescado', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Albacora', 'Pescado', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Corvina', 'Pescado', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Calamar', 'Molusco', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Pulpo', 'Molusco', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true),
    ('Pargo', 'Pescado', 'Producto de demostración; las ofertas asociadas no son precios reales de Manta.', true)
  returning id, name
),
demo_merchants as (
  insert into public.merchants (name, market, location, user_id, is_demo)
  values
    ('[DEMO] Puesto Brisa Marina', 'Mercado ficticio Costa Azul', 'Manta, Ecuador · ubicación ficticia de demostración', null, true),
    ('[DEMO] Puesto Ola Fresca', 'Mercado ficticio Costa Azul', 'Manta, Ecuador · ubicación ficticia de demostración', null, true),
    ('[DEMO] Puesto Sabor de Costa', 'Mercado ficticio Bahía Clara', 'Manta, Ecuador · ubicación ficticia de demostración', null, true),
    ('[DEMO] Puesto Mar Abierto', 'Mercado ficticio Bahía Clara', 'Manta, Ecuador · ubicación ficticia de demostración', null, true)
  returning id, name
),
prices (product_name, base_price) as (
  values ('Atún', 3.10::numeric), ('Camarón', 4.80), ('Dorado', 3.60),
    ('Albacora', 2.90), ('Corvina', 4.20), ('Calamar', 4.00), ('Pulpo', 5.60), ('Pargo', 4.50)
),
adjustments (merchant_name, price_delta, unavailable_product) as (
  values
    ('[DEMO] Puesto Brisa Marina', 0.00::numeric, 'Pulpo'),
    ('[DEMO] Puesto Ola Fresca', 0.35, 'Dorado'),
    ('[DEMO] Puesto Sabor de Costa', -0.20, 'Camarón'),
    ('[DEMO] Puesto Mar Abierto', 0.55, 'Calamar')
)
insert into public.offers (product_id, merchant_id, price_per_lb, available, is_demo)
select p.id, m.id, prices.base_price + a.price_delta,
  p.name <> a.unavailable_product, true
from demo_products p
join prices on prices.product_name = p.name
cross join demo_merchants m
join adjustments a on a.merchant_name = m.name;

-- Publicación existente inspeccionada previamente; solo se añade offers.
alter publication supabase_realtime add table public.offers;
