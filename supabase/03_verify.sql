-- Run this read-only query after 01. Check 10 waits for the first admin in 02.
-- Keep checks and catalog counts together for editors that show only the last result.
with tables as (
  select c.relname, c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and c.relname in ('profiles','user_roles','products','orders','order_items','admin_notifications')
), rpcs as (
  select p.oid, p.prosecdef from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in ('create_order','update_order_status','cancel_order')
), checks as (
select '01  Six tables have RLS' as check_name, count(*) = 6 and bool_and(relrowsecurity) as passed from tables
union all
select '02  Every table has a policy', count(distinct tablename) = 6 from pg_policies
  where schemaname = 'public' and tablename in (select relname from tables)
union all
select '03  Only signed-in clients can execute the three API wrappers', count(*) = 3 and
  bool_and(not prosecdef and has_function_privilege('authenticated',oid,'EXECUTE')
           and not has_function_privilege('anon',oid,'EXECUTE')) from rpcs
union all
select '04  No direct writes to orders, items or roles by web clients', not exists (
  select 1 from (values ('anon'),('authenticated')) r(who)
  cross join (values ('public.orders'),('public.order_items'),('public.user_roles')) t(relation_name)
  where has_table_privilege(r.who::name,t.relation_name,'DELETE,TRUNCATE')
     or has_any_column_privilege(r.who::name,t.relation_name,'INSERT,UPDATE')
)
union all
select '05  Guests can read active products via RLS', has_table_privilege('anon','public.products','SELECT')
  and not has_table_privilege('anon','public.products','DELETE,TRUNCATE')
  and not has_any_column_privilege('anon','public.products','INSERT,UPDATE')
union all
select '06  All expected triggers are enabled', count(*) = 4 from pg_trigger
  where not tgisinternal and tgenabled in ('O','A') and
    (tgname,tgrelid) in (('alt_signup','auth.users'::regclass),
      ('alt_product_updated','public.products'::regclass),
      ('alt_product_delete','public.products'::regclass),
      ('alt_order_notifications','public.orders'::regclass))
union all
select '07  Realtime includes all three tables', count(*) = 3 from pg_publication_tables
  where pubname = 'supabase_realtime' and schemaname = 'public'
    and tablename in ('products','orders','admin_notifications')
union all
select '08  Every Auth user has a profile and role', not exists (
  select 1 from auth.users u left join public.profiles p on p.id = u.id
  left join public.user_roles r on r.user_id = u.id where p.id is null or r.user_id is null
)
union all
select '09  Initial catalog has 21 products', count(*) = 21 from public.products
union all
select '10  At least one confirmed admin exists', exists (
  select 1 from public.user_roles r join auth.users u on u.id = r.user_id
  where r.role = 'admin' and u.email_confirmed_at is not null
)
), catalog as (
  select count(*) as products, count(*) filter (where is_active) as visible_products,
    count(*) filter (where is_active and stock_quantity > 0) as available_products
  from public.products
)
select checks.*, catalog.* from checks cross join catalog order by check_name;
