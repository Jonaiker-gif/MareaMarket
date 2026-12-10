-- Verificación de solo lectura. Ejecutar únicamente en mareamarket.
-- Inspecciona los permisos efectivos, las políticas y la configuración.
-- No sustituye una prueba integral con sesiones reales de dos comerciantes.
with checks (prueba, correcta) as (
  values
  ('8 productos demo', (select count(*) = 8 and bool_and(is_demo) from public.products)),
  ('4 comerciantes ficticios sin usuario', (select count(*) = 4 and bool_and(is_demo and user_id is null and name like '[DEMO]%') from public.merchants)),
  ('32 ofertas demo', (select count(*) = 32 and bool_and(is_demo) from public.offers)),
  ('Disponibilidad variada', (select bool_or(available) and bool_or(not available) from public.offers)),
  ('Precios distintos entre comerciantes', (select count(*) = 8 from (select product_id from public.offers group by product_id having count(distinct price_per_lb) >= 3) p)),
  ('RLS habilitado en las tres tablas', (select count(*) = 3 and bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('products','merchants','offers'))),
  ('Lectura pública explícita', (select bool_and(has_table_privilege('anon', t, 'SELECT') and has_table_privilege('authenticated', t, 'SELECT')) from unnest(array['public.products','public.merchants','public.offers']) t)),
  ('Sin escritura anónima', (select bool_and(not has_any_column_privilege('anon',t,'INSERT') and not has_any_column_privilege('anon',t,'UPDATE') and not has_table_privilege('anon',t,'DELETE,TRUNCATE')) from unnest(array['public.products','public.merchants','public.offers']) t)),
  ('Comerciantes y productos solo administrables en Supabase', (select bool_and(not has_any_column_privilege('authenticated',t,'INSERT') and not has_any_column_privilege('authenticated',t,'UPDATE') and not has_table_privilege('authenticated',t,'DELETE,TRUNCATE')) from unnest(array['public.products','public.merchants']) t)),
  ('Solo precio y disponibilidad editables', has_column_privilege('authenticated','public.offers','price_per_lb','UPDATE') and has_column_privilege('authenticated','public.offers','available','UPDATE') and (select bool_and(not has_column_privilege('authenticated','public.offers',c,'UPDATE')) from unnest(array['id','product_id','merchant_id','updated_at','is_demo']) c)),
  ('Insert solo con columnas permitidas', (select bool_and(has_column_privilege('authenticated','public.offers',c,'INSERT')) from unnest(array['product_id','merchant_id','price_per_lb','available']) c) and not has_column_privilege('authenticated','public.offers','is_demo','INSERT')),
  ('RLS de UPDATE valida propietario anterior y nuevo', (select count(*) = 1 from pg_policies where schemaname='public' and tablename='offers' and cmd='UPDATE' and roles=array['authenticated']::name[] and qual like '%auth.uid()%' and qual like '%merchants%' and with_check like '%auth.uid()%' and with_check like '%merchants%' and qual like '%is_anonymous%' and with_check like '%is_anonymous%')),
  ('RLS de INSERT y DELETE valida relación con comerciante', (select count(*) = 2 from pg_policies where schemaname='public' and tablename='offers' and cmd in ('INSERT','DELETE') and roles=array['authenticated']::name[] and coalesce(qual,with_check) like '%auth.uid()%' and coalesce(qual,with_check) like '%merchants%')),
  ('Sin políticas de escritura en catálogo o comerciantes', (select count(*)=0 from pg_policies where schemaname='public' and tablename in ('products','merchants') and cmd <> 'SELECT')),
  ('Restricciones de ofertas presentes', (select count(*)=2 from pg_constraint where conrelid='public.offers'::regclass and conname in ('offers_price_per_lb_positive','offers_product_merchant_unique'))),
  ('Actualización automática de fecha', (select count(*)=1 from pg_trigger where tgrelid='public.offers'::regclass and tgname='offers_set_updated_at' and not tgisinternal)),
  ('Realtime habilitado solo para offers', (select count(*)=1 and bool_and(tablename='offers') from pg_publication_tables where pubname='supabase_realtime' and schemaname='public'))
)
select prueba, coalesce(correcta,false) as correcta from checks;
