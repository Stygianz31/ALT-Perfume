-- ALT Perfume | 01 | Bootstrap a NEW, empty hosted Supabase project.
-- Run the entire file once in the SQL Editor as postgres. No DROP or data reset.
-- On error, the transaction rolls back. Do not rerun on an initialized shop.
begin;

create schema alt_private;
revoke all on schema alt_private from public, anon, authenticated;
grant usage on schema alt_private to authenticated;
grant usage on schema public to anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (btrim(full_name) <> ''),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer','admin'))
);

create table public.products (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> ''),
  description text not null check (btrim(description) <> ''),
  price numeric(12,2) not null check (price > 0 and price <> 'NaN'::numeric),
  category text not null check (btrim(category) <> ''),
  notes text[] not null default '{}'
    check (coalesce(array_ndims(notes),1) = 1 and array_position(notes, null) is null),
  tone text not null default 'rose' check (tone in ('rose','amber','sage','lilac','sand','blush')),
  image text check (image is null or image ~* '^https://[^/[:space:]]+' or
    (left(image,1) = '/' and left(image,2) <> '//' and position(chr(92) in image) = 0)),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_reference text not null unique default
    ('ALT-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,16))),
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null check (btrim(customer_name) <> ''),
  customer_email text not null,
  customer_contact text not null,
  delivery_method text not null check (delivery_method in ('store-pickup','home-delivery')),
  delivery_address jsonb,
  payment_method text not null default 'cash-on-delivery' check (payment_method = 'cash-on-delivery'),
  subtotal numeric(16,2) not null check (subtotal > 0 and subtotal <> 'NaN'::numeric),
  delivery_fee numeric(6,2) not null check (delivery_fee in (0,10)),
  total numeric(16,2) generated always as (subtotal + delivery_fee) stored,
  status text not null default 'Order Placed' check (status in
    ('Order Placed','Confirmed','Preparing','Ready for Pickup','Out for Delivery','Completed','Cancelled')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  preparing_at timestamptz,
  ready_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  cancelled_by uuid references auth.users(id) on delete set null,
  check ((delivery_method = 'store-pickup' and delivery_address is null and delivery_fee = 0)
      or (delivery_method = 'home-delivery' and delivery_address is not null
          and jsonb_typeof(delivery_address) = 'object')),
  check (status <> 'Ready for Pickup' or delivery_method = 'store-pickup'),
  check (status <> 'Out for Delivery' or delivery_method = 'home-delivery'),
  check ((status = 'Cancelled') = (cancelled_at is not null)),
  check ((status = 'Completed') = (completed_at is not null))
);

-- Store a complete snapshot. Deleting a finished product preserves the original item.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  description text not null,
  price numeric(12,2) not null check (price > 0 and price <> 'NaN'::numeric),
  category text not null,
  notes text[] not null,
  tone text not null,
  image text,
  quantity integer not null check (quantity > 0),
  unique (order_id, product_id)
);

create table public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  order_reference text not null,
  event_type text not null check (event_type in ('new_order','status_changed','cancelled')),
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index products_active_name on public.products(name,id) where is_active;
create index products_created on public.products(created_at desc,id);
create index orders_owner_date on public.orders(user_id,created_at desc,id);
create index orders_date on public.orders(created_at desc,id);
create index orders_cancelled_by on public.orders(cancelled_by) where cancelled_by is not null;
create index order_items_product on public.order_items(product_id);
create index notifications_owner_date on public.admin_notifications(admin_user_id,created_at desc);
create index notifications_order on public.admin_notifications(order_id);
create index user_roles_admin on public.user_roles(user_id) where role = 'admin';

-- Explicit grants also cover projects with automatic API grants turned off.
revoke all on public.profiles, public.user_roles, public.products, public.orders,
  public.order_items, public.admin_notifications from public, anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.profiles, public.user_roles, public.orders, public.order_items,
  public.admin_notifications to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert (id,name,description,price,category,notes,tone,image,stock_quantity,is_active),
      update (name,description,price,category,notes,tone,image,stock_quantity,is_active),
      delete on public.products to authenticated;
grant update (is_read) on public.admin_notifications to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_notifications enable row level security;

create policy profiles_own_read on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_own_name on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy roles_own_read on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- Caller can read only their own role. This helper needs no elevated privileges.
create function alt_private.is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

create policy products_public_read on public.products for select to anon,authenticated
  using (is_active);
create policy products_admin_read on public.products for select to authenticated
  using ((select alt_private.is_admin()));
create policy products_admin_create on public.products for insert to authenticated
  with check ((select alt_private.is_admin()));
create policy products_admin_edit on public.products for update to authenticated
  using ((select alt_private.is_admin())) with check ((select alt_private.is_admin()));
create policy products_admin_delete on public.products for delete to authenticated
  using ((select alt_private.is_admin()));
create policy orders_read on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select alt_private.is_admin()));
create policy items_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_items.order_id));
create policy notifications_own_read on public.admin_notifications for select to authenticated
  using (admin_user_id = (select auth.uid()) and (select alt_private.is_admin()));
create policy notifications_mark_read on public.admin_notifications for update to authenticated
  using (admin_user_id = (select auth.uid()) and (select alt_private.is_admin()))
  with check (admin_user_id = (select auth.uid()) and (select alt_private.is_admin()) and is_read);

-- Only a display name comes from signup metadata. Membership always starts as customer.
create function alt_private.on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, coalesce(nullif(btrim(new.raw_user_meta_data->>'full_name'),''),'Customer'))
  on conflict (id) do nothing;
  insert into public.user_roles(user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger alt_signup after insert on auth.users
  for each row execute function alt_private.on_signup();

-- Also support a project owner who already registered in this new Auth instance.
insert into public.profiles(id,full_name)
  select id, coalesce(nullif(btrim(raw_user_meta_data->>'full_name'),''),'Customer') from auth.users
  on conflict (id) do nothing;
insert into public.user_roles(user_id) select id from auth.users on conflict (user_id) do nothing;

create function alt_private.touch_product() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger alt_product_updated before update on public.products
  for each row execute function alt_private.touch_product();

-- Cancellation must still have a product to which it can return inventory.
create function alt_private.guard_product_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.order_items i join public.orders o on o.id = i.order_id
    where i.product_id = old.id and o.status in ('Order Placed','Confirmed')
  ) then
    raise exception 'This product can still be returned to inventory. Deactivate it instead.';
  end if;
  return old;
end;
$$;
create trigger alt_product_delete before delete on public.products
  for each row execute function alt_private.guard_product_delete();

create function alt_private.notify_admins() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind text;
  heading text;
begin
  if tg_op = 'INSERT' then
    kind := 'new_order';
    heading := 'New order';
  elsif new.status is not distinct from old.status then
    return new;
  elsif new.status = 'Cancelled' then
    kind := 'cancelled';
    heading := 'Order cancelled';
  else
    kind := 'status_changed';
    heading := 'Order updated';
  end if;
  insert into public.admin_notifications
    (admin_user_id,order_id,order_reference,event_type,title,message)
  select user_id, new.id, new.order_reference, kind, heading,
         new.order_reference || ' · ' || new.status
    from public.user_roles where role = 'admin';
  return new;
end;
$$;
create trigger alt_order_notifications after insert or update of status on public.orders
  for each row execute function alt_private.notify_admins();

-- Privileged implementations live outside exposed schemas. API wrappers below
-- use caller permissions. Validate identity and inputs even on direct calls.
create function alt_private.place_order(
  p_items jsonb, p_delivery_method text, p_customer_name text,
  p_customer_contact text, p_delivery_address jsonb
) returns table (
  created_order_id uuid, created_order_reference text, created_at timestamptz,
  subtotal numeric, delivery_fee numeric, total numeric
)
language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  buyer_email text;
  buyer_name text := btrim(p_customer_name);
  phone text := btrim(p_customer_contact);
  address jsonb;
  field text;
  lines jsonb;
  line record;
  unit_price numeric;
  amount numeric := 0;
  units bigint := 0;
  fee numeric;
  receipt public.orders%rowtype;
begin
  select u.email into buyer_email from auth.users u
    where u.id = buyer and u.email_confirmed_at is not null;
  if buyer is null or nullif(buyer_email,'') is null then
    raise exception 'Sign in with a verified email to order.' using errcode = '42501';
  end if;
  if buyer_name is null or buyer_name !~ '[^[:space:]]' or phone is null or
     regexp_replace(phone,'[[:space:]()-]','','g') !~ '^(09[0-9]{9}|[+]?639[0-9]{9})$' then
    raise exception 'Enter your name and a valid Philippine mobile number.';
  end if;

  if p_delivery_method = 'home-delivery' then
    if jsonb_typeof(p_delivery_address) is distinct from 'object' then
      raise exception 'A delivery address is required.';
    end if;
    foreach field in array array['region','province','city','barangay','street','landmark','instructions'] loop
      if p_delivery_address ? field and jsonb_typeof(p_delivery_address->field) <> 'string' then
        raise exception 'Invalid address field: %', field;
      end if;
      if field not in ('landmark','instructions') and
         coalesce(p_delivery_address->>field,'') !~ '[^[:space:]]' then
        raise exception 'Missing address field: %', field;
      end if;
    end loop;
    address := jsonb_build_object(
      'fullName',buyer_name, 'contactNumber',phone,
      'region',btrim(p_delivery_address->>'region'),
      'province',btrim(p_delivery_address->>'province'),
      'city',btrim(p_delivery_address->>'city'),
      'barangay',btrim(p_delivery_address->>'barangay'),
      'street',btrim(p_delivery_address->>'street'),
      'landmark',coalesce(btrim(p_delivery_address->>'landmark'),''),
      'instructions',coalesce(btrim(p_delivery_address->>'instructions'),'')
    );
  elsif p_delivery_method = 'store-pickup' then
    address := null;
  else
    raise exception 'Select store pickup or home delivery.';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Cart must be an array.';
  end if;
  if jsonb_array_length(p_items) = 0 or exists (
    select 1 from jsonb_array_elements(p_items) as e(item)
    where jsonb_typeof(item) is distinct from 'object'
       or jsonb_typeof(item->'id') is distinct from 'string'
       or nullif(btrim(item->>'id'),'') is null
       or jsonb_typeof(item->'quantity') is distinct from 'number'
       or (item->>'quantity') !~ '^[1-9][0-9]{0,9}$'
  ) then
    raise exception 'A nonempty cart with positive whole quantities is required.';
  end if;

  -- Discard all client-supplied fields except product ID and quantity.
  -- Aggregate duplicates before acquiring product locks in deterministic order.
  select jsonb_agg(to_jsonb(grouped)) into lines from (
    select item->>'id' as id, sum((item->>'quantity')::bigint) as qty
    from jsonb_array_elements(p_items) as e(item)
    group by item->>'id'
  ) as grouped;
  for line in
    select x.id, x.qty from jsonb_to_recordset(lines) as x(id text,qty numeric) order by x.id
  loop
    -- UPDATE waits for concurrent writers and rechecks the stock condition.
    -- Any exception rolls back all earlier deductions and notifications.
    update public.products p
       set stock_quantity = p.stock_quantity - line.qty::integer
     where p.id = line.id and p.is_active and p.stock_quantity >= line.qty
     returning p.price into unit_price;
    if not found then
      raise exception 'One or more products are unavailable in the requested quantity.';
    end if;
    amount := amount + line.qty * unit_price;
    units := units + line.qty;
  end loop;

  fee := case when p_delivery_method = 'home-delivery' and units = 1 then 10 else 0 end;
  insert into public.orders as o
    (user_id,customer_name,customer_email,customer_contact,delivery_method,delivery_address,subtotal,delivery_fee)
    values (buyer,buyer_name,buyer_email,phone,p_delivery_method,address,amount,fee)
    returning o.* into receipt;

  insert into public.order_items
    (order_id,product_id,product_name,description,price,category,notes,tone,image,quantity)
    select receipt.id,p.id,p.name,p.description,p.price,p.category,p.notes,p.tone,p.image,x.qty
    from jsonb_to_recordset(lines) as x(id text,qty integer)
    join public.products p on p.id = x.id;

  return query select receipt.id,receipt.order_reference,receipt.created_at,
                      receipt.subtotal,receipt.delivery_fee,receipt.total;
end;
$$;

create function alt_private.advance_order(p_order_id uuid, p_new_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  current_order public.orders%rowtype;
  next_status text;
  changed_at timestamptz;
begin
  if not alt_private.is_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  select * into current_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  next_status := case current_order.status
    when 'Order Placed' then 'Confirmed'
    when 'Confirmed' then 'Preparing'
    when 'Preparing' then case when current_order.delivery_method = 'store-pickup'
      then 'Ready for Pickup' else 'Out for Delivery' end
    when 'Ready for Pickup' then 'Completed'
    when 'Out for Delivery' then 'Completed'
  end;
  if next_status is null or p_new_status is distinct from next_status then
    raise exception 'Invalid order status transition.';
  end if;
  changed_at := clock_timestamp();
  update public.orders set
    status = next_status,
    confirmed_at = case when next_status = 'Confirmed' then changed_at else confirmed_at end,
    preparing_at = case when next_status = 'Preparing' then changed_at else preparing_at end,
    ready_at = case when next_status in ('Ready for Pickup','Out for Delivery') then changed_at else ready_at end,
    completed_at = case when next_status = 'Completed' then changed_at else completed_at end
  where id = p_order_id;
end;
$$;

create function alt_private.cancel_and_restock(p_order_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_status text;
  line record;
begin
  if not alt_private.is_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_reason is null or p_reason !~ '[^[:space:]]' or length(btrim(p_reason)) > 500 then
    raise exception 'Provide a cancellation reason of 1 to 500 characters.';
  end if;
  select status into old_status from public.orders where id = p_order_id for update;
  if not found or old_status not in ('Order Placed','Confirmed') then
    raise exception 'Order cannot be cancelled.';
  end if;
  for line in
    select product_id,quantity from public.order_items where order_id = p_order_id order by product_id
  loop
    update public.products set stock_quantity = stock_quantity + line.quantity where id = line.product_id;
    if not found then raise exception 'Cannot restore a missing product.'; end if;
  end loop;
  update public.orders set status = 'Cancelled', cancelled_at = clock_timestamp(),
    cancelled_by = auth.uid(), cancellation_reason = btrim(p_reason)
    where id = p_order_id;
end;
$$;

-- Exact PostgREST names and JSON keys used by src/pages/Cart.tsx and src/admin/AdminDashboard.tsx.
create function public.create_order(
  p_items jsonb, p_delivery_method text, p_customer_name text,
  p_customer_contact text, p_delivery_address jsonb
) returns table (
  created_order_id uuid, created_order_reference text, created_at timestamptz,
  subtotal numeric, delivery_fee numeric, total numeric
)
language sql security invoker set search_path = '' as $$
  select * from alt_private.place_order($1,$2,$3,$4,$5);
$$;
create function public.update_order_status(p_order_id uuid,p_new_status text)
returns void language sql security invoker set search_path = '' as $$
  select alt_private.advance_order($1,$2);
$$;
create function public.cancel_order(p_order_id uuid,p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select alt_private.cancel_and_restock($1,$2);
$$;

revoke all on all functions in schema alt_private from public, anon, authenticated;
revoke all on function public.create_order(jsonb,text,text,text,jsonb),
  public.update_order_status(uuid,text), public.cancel_order(uuid,text) from public, anon, authenticated;
grant execute on function alt_private.is_admin(),
  alt_private.place_order(jsonb,text,text,text,jsonb), alt_private.advance_order(uuid,text),
  alt_private.cancel_and_restock(uuid,text), public.create_order(jsonb,text,text,text,jsonb),
  public.update_order_status(uuid,text), public.cancel_order(uuid,text) to authenticated;

-- Keep all existing Realtime publication members. Only add subscribed tables.
do $$
declare
  relation_name text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
  foreach relation_name in array array['products','orders','admin_notifications'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = relation_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I',relation_name);
    end if;
  end loop;
end;
$$;

-- Catalog copied from src/data/products.ts. All 21 start active with ZERO inventory.
insert into public.products (id,name,description,price,category,notes,tone,image) values
  ('bare-v','Bare V','Sweet • Floral • Soft',150,'Sweet',array['Sweet','Floral','Soft'],'amber','/images/products/BareV.jpg'),
  ('eclaire','Eclaire','Sweet • Floral • Soft',150,'Sweet',array['Sweet','Floral','Soft'],'rose','/images/products/Eclaire.jpg'),
  ('eternity','Eternity','Fresh • Clean • Invigorating',150,'Fresh',array['Clean','Fresh','Citrus'],'sand','/images/products/Eternity.jpg'),
  ('hboz','HBOZ','Woody • Bold • Sophisticated',150,'Woody',array['Woody','Dark','Bold'],'sand','/images/products/Hboz.jpg'),
  ('lc-black','LC Black','Woody • Warm • Mysterious',150,'Woody',array['Woody','Warm','Bold'],'sand','/images/products/LCblack.jpg'),
  ('pl-sport','PL Sport','Fresh • Clean • Invigorating',150,'Fresh',array['Clean','Fresh','Citrus'],'sage','/images/products/PLsport.jpg'),
  ('victus','Victus','Woody • Bold • Sophisticated',150,'Woody',array['Woody','Dark','Bold'],'rose','/images/products/Victus.jpg'),
  ('bad-boy','Bad Boy','Woody • Bold • Sophisticated',150,'Woody',array['Woody','Dark','Bold'],'sage','/images/products/badboy.jpg'),
  ('ck-one','CK One','Fresh • Clean • Invigorating',150,'Fresh',array['Clean','Fresh','Citrus'],'lilac','/images/products/ckone_calvinK.jpg'),
  ('eros','Eros','Woody • Bold • Sophisticated',150,'Woody',array['Woody','Warm','Bold'],'sage','/images/products/eros.jpg'),
  ('scandal','Scandal','Floral • Soft • Graceful',150,'Floral',array['Floral','Light','Garden'],'rose','/images/products/scandal.jpg'),
  ('sweet-candy','Sweet Candy','Sweet • Floral • Elegant',150,'Sweet',array['Sweet','Floral','Soft'],'blush','/images/products/sweetcandy.jpg'),
  ('meow','Meow','Women''s EDP • 85 ml • Sweet • Floral • Playful',150,'Sweet',array['Sweet','Floral','Playful'],'blush','/images/products/meow.jpg'),
  ('lc-white','LC White','Men''s EDP • 85 ml • Fresh • Clean • Refined',150,'Fresh',array['Fresh','Clean','Refined'],'sand','/images/products/LCwhite.jpg'),
  ('marshmallow','Marshmallow','Women''s EDP • 80 ml • Sweet • Soft • Cozy',150,'Sweet',array['Sweet','Soft','Cozy'],'rose','/images/products/marshmallow.jpg'),
  ('ametis','Ametis','Women''s EDP • 85 ml • Floral • Soft • Graceful',150,'Floral',array['Floral','Soft','Graceful'],'lilac','/images/products/ametis.jpg'),
  ('dark-temp','Dark Temp','Men''s EDP • 85 ml • Woody • Warm • Bold',150,'Woody',array['Woody','Warm','Bold'],'amber','/images/products/darktemp.jpg'),
  ('1m','1M','Men''s EDP • 85 ml • Fresh • Aromatic • Confident',150,'Fresh',array['Fresh','Aromatic','Confident'],'sand','/images/products/1M.jpg'),
  ('cucumber','Cucumber','Women''s EDP • 85 ml • Fresh • Green • Crisp',150,'Fresh',array['Fresh','Green','Crisp'],'sage','/images/products/Cucumber.jpg'),
  ('svge','SVGE','Men''s EDP • 85 ml • Woody • Fresh • Confident',150,'Woody',array['Woody','Fresh','Confident'],'sage','/images/products/SVGE.jpg'),
  ('cold','Cold','Men''s EDP • 85 ml • Fresh • Clean • Cool',150,'Fresh',array['Fresh','Clean','Cool'],'lilac','/images/products/cold.jpg');

notify pgrst, 'reload schema';
commit;
