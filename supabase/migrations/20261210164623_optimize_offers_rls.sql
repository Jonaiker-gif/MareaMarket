-- Cachear la llamada a auth.jwt() como una subconsulta escalar directa.
alter policy offers_owner_insert on public.offers
with check (
  (select auth.uid()) is not null
  and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (select id from public.merchants where user_id = (select auth.uid()))
);

alter policy offers_owner_update on public.offers
using (
  (select auth.uid()) is not null
  and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (select id from public.merchants where user_id = (select auth.uid()))
)
with check (
  (select auth.uid()) is not null
  and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (select id from public.merchants where user_id = (select auth.uid()))
);

alter policy offers_owner_delete on public.offers
using (
  (select auth.uid()) is not null
  and ((select auth.jwt()) ->> 'is_anonymous') is distinct from 'true'
  and merchant_id in (select id from public.merchants where user_id = (select auth.uid()))
);
