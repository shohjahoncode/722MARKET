-- ============================================================================
-- 722 MARKET — Supabase PostgreSQL sxemasi
-- Supabase Dashboard -> SQL Editor ichida to‘liq ishga tushiring (bir marta).
-- ============================================================================
create extension if not exists pgcrypto;

-- ---------- Foydalanuvchi profillari (admin roli shu yerda) -----------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- ---------- Katalog -----------------------------------------------------------
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  image_url text,
  parent_id uuid references categories(id) on delete set null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  category_id uuid references categories(id) on delete set null,
  supplier_id uuid references suppliers(id) on delete set null,
  name text not null,
  description text,
  image_url text,
  unit text not null default 'dona',            -- sotish birligi: dona, kg, litr ...
  weight text,                                  -- ko‘rsatiladigan hajm/og‘irlik: "1 L", "500 g"
  price numeric(12,0) not null check (price >= 0),
  cost_price numeric(12,0) not null default 0 check (cost_price >= 0),
  discount_percent int not null default 0 check (discount_percent between 0 and 90),
  stock numeric(12,3) not null default 0 check (stock >= 0),
  low_stock_threshold numeric(12,3) not null default 5,
  is_active boolean not null default true,
  is_popular boolean not null default false,
  is_recommended boolean not null default false,
  sold_count numeric(12,3) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists products_category_idx on products(category_id);
create index if not exists products_name_idx on products using gin (to_tsvector('simple', name));

-- ---------- Mijozlar va buyurtmalar ---------------------------------------------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text unique not null,
  address text,
  created_at timestamptz not null default now()
);

create sequence if not exists order_no_seq start 722001;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint not null unique default nextval('order_no_seq'),
  customer_id uuid references customers(id) on delete set null,
  customer_name text not null,
  phone text not null,
  address text not null,
  note text,
  payment_method text not null,
  status text not null default 'new'
    check (status in ('new','accepted','preparing','delivering','delivered','cancelled')),
  subtotal numeric(12,0) not null,
  delivery_fee numeric(12,0) not null default 0,
  total numeric(12,0) not null,
  cost_total numeric(12,0) not null default 0,
  stock_deducted boolean not null default false,
  telegram_message_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on orders(created_at desc);
create index if not exists orders_phone_idx on orders(phone);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  name text not null,
  unit text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_price numeric(12,0) not null,
  unit_cost numeric(12,0) not null default 0
);
create index if not exists order_items_order_idx on order_items(order_id);

-- ---------- Moliya, xodimlar, kontent ---------------------------------------------
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  amount numeric(12,0) not null check (amount >= 0),
  spent_at date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  position text,
  salary numeric(12,0) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  link text,
  discount_percent int not null default 0,
  starts_at date,
  ends_at date,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  author text not null check (char_length(author) between 2 and 80),
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 3 and 600),
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  fee numeric(12,0) not null default 0,
  min_order numeric(12,0) not null default 0,
  eta text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value text not null default ''
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'order',
  title text not null,
  body text,
  order_id uuid references orders(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists notification_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id) on delete cascade,
  kind text not null,               -- 'telegram_new' | 'telegram_sync' | 'telegram_callback'
  ok boolean not null,
  error text,
  created_at timestamptz not null default now()
);

create table if not exists login_attempts (
  id bigserial primary key,
  ip text not null,
  identifier text,
  success boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts(ip, created_at desc);

-- ============================================================================
-- RLS
-- ============================================================================
do $$
declare t text;
begin
  foreach t in array array['profiles','categories','suppliers','products','customers','orders',
    'order_items','expenses','staff','promotions','reviews','delivery_zones','settings',
    'notifications','notification_logs','login_attempts']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists admin_all on %I', t);
    -- login_attempts faqat service_role orqali; admin siyosati kerak emas
    if t <> 'login_attempts' then
      execute format('create policy admin_all on %I for all using (is_admin()) with check (is_admin())', t);
    end if;
  end loop;
end $$;

-- Foydalanuvchi faqat o‘z profilini o‘qiy oladi. Yozish yo‘q => o‘zini admin qila olmaydi.
drop policy if exists own_profile_read on profiles;
create policy own_profile_read on profiles for select using (id = auth.uid());

-- Ochiq (anonim) o‘qish: faqat saytda ko‘rinadigan ma’lumotlar
drop policy if exists public_read on categories;
create policy public_read on categories for select using (is_active);
drop policy if exists public_read on products;
create policy public_read on products for select using (is_active);
drop policy if exists public_read on promotions;
create policy public_read on promotions for select using (
  is_active and (starts_at is null or starts_at <= current_date) and (ends_at is null or ends_at >= current_date));
drop policy if exists public_read on reviews;
create policy public_read on reviews for select using (is_approved);
drop policy if exists public_read on delivery_zones;
create policy public_read on delivery_zones for select using (is_active);
drop policy if exists public_read on settings;
create policy public_read on settings for select using (true);   -- settings ichida sir saqlanmaydi!

-- Fikr qoldirish: tasdiqlanmagan holatda
drop policy if exists public_insert on reviews;
create policy public_insert on reviews for insert with check (is_approved = false);

-- orders, order_items, customers, expenses va h.k.: ochiq siyosat YO‘Q (faqat admin / service_role)

-- ============================================================================
-- Storage (rasmlar). Yozish faqat server (service_role) orqali.
-- ============================================================================
insert into storage.buckets (id, name, public) values ('media','media', true)
on conflict (id) do nothing;
drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');

-- ============================================================================
-- RPC: buyurtma yaratish (narxlar SERVERDA bazadan olinadi, mijozga ishonilmaydi)
-- ============================================================================
create or replace function create_order(
  p_name text, p_phone text, p_address text, p_note text, p_payment text, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  it jsonb; prod products%rowtype; qty numeric; fp numeric;
  v_sub numeric := 0; v_cost numeric := 0; v_fee numeric; v_free numeric; v_base numeric;
  v_methods text; v_cust uuid; v_order orders%rowtype;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Savat bo‘sh';
  end if;

  select coalesce(value,'Naqd pul') into v_methods from settings where key='payment_methods';
  if v_methods is null then v_methods := 'Naqd pul'||E'\n'||'Bank kartasi'; end if;
  if not (p_payment = any (string_to_array(v_methods, E'\n'))) then
    raise exception 'To‘lov usuli noto‘g‘ri';
  end if;

  insert into customers (full_name, phone, address) values (p_name, p_phone, p_address)
  on conflict (phone) do update set full_name = excluded.full_name, address = excluded.address
  returning id into v_cust;

  insert into orders (customer_id, customer_name, phone, address, note, payment_method, subtotal, total)
  values (v_cust, p_name, p_phone, p_address, nullif(p_note,''), p_payment, 0, 0)
  returning * into v_order;

  for it in select * from jsonb_array_elements(p_items) loop
    qty := (it->>'qty')::numeric;
    if qty is null or qty <= 0 or qty > 999 then raise exception 'Miqdor noto‘g‘ri'; end if;
    select * into prod from products where id = (it->>'id')::uuid and is_active for share;
    if not found then raise exception 'Mahsulot topilmadi'; end if;
    if prod.stock < qty then raise exception '“%” omborda yetarli emas (qoldiq: %)', prod.name, prod.stock; end if;
    fp := round(prod.price * (100 - prod.discount_percent) / 100);
    v_sub := v_sub + fp * qty;
    v_cost := v_cost + prod.cost_price * qty;
    insert into order_items (order_id, product_id, name, unit, quantity, unit_price, unit_cost)
    values (v_order.id, prod.id, prod.name, prod.unit, qty, fp, prod.cost_price);
  end loop;

  select coalesce(nullif(value,'')::numeric, 0) into v_base from settings where key='delivery_fee';
  select coalesce(nullif(value,'')::numeric, 0) into v_free from settings where key='free_delivery_from';
  v_fee := coalesce(v_base,0);
  if coalesce(v_free,0) > 0 and v_sub >= v_free then v_fee := 0; end if;

  update orders set subtotal = round(v_sub), delivery_fee = v_fee, total = round(v_sub) + v_fee,
    cost_total = round(v_cost) where id = v_order.id returning * into v_order;

  insert into notifications (type, title, body, order_id)
  values ('order', 'Yangi buyurtma #' || v_order.order_no, p_name || ' • ' || v_order.total || ' so‘m', v_order.id);

  return jsonb_build_object('id', v_order.id, 'order_no', v_order.order_no, 'total', v_order.total);
end $$;

-- ============================================================================
-- RPC: holatni o‘zgartirish + ombor qoldig‘ini to‘g‘ri yuritish
-- ============================================================================
create or replace function set_order_status(p_order uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o orders%rowtype; r record;
begin
  if p_status not in ('new','accepted','preparing','delivering','delivered','cancelled') then
    raise exception 'Holat noto‘g‘ri';
  end if;
  select * into o from orders where id = p_order for update;
  if not found then raise exception 'Buyurtma topilmadi'; end if;
  if o.status in ('delivered','cancelled') and o.status <> p_status then
    raise exception 'Yakunlangan buyurtma holatini o‘zgartirib bo‘lmaydi';
  end if;

  if p_status in ('accepted','preparing','delivering','delivered') and not o.stock_deducted then
    for r in select * from order_items where order_id = o.id and product_id is not null loop
      update products set stock = stock - r.quantity, sold_count = sold_count + r.quantity
        where id = r.product_id and stock >= r.quantity;
      if not found then raise exception '“%” omborda yetarli emas', r.name; end if;
    end loop;
    update orders set stock_deducted = true where id = o.id;
  elsif p_status in ('new','cancelled') and o.stock_deducted then
    for r in select * from order_items where order_id = o.id and product_id is not null loop
      update products set stock = stock + r.quantity, sold_count = greatest(sold_count - r.quantity, 0)
        where id = r.product_id;
    end loop;
    update orders set stock_deducted = false where id = o.id;
  end if;

  update orders set status = p_status, updated_at = now() where id = o.id;
  return jsonb_build_object('id', o.id, 'order_no', o.order_no, 'status', p_status);
end $$;

-- ============================================================================
-- RPC: statistika (haqiqiy yozuvlardan). Hisob: bekor qilinmagan buyurtmalar.
-- ============================================================================
create or replace function admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  tz text := 'Asia/Tashkent';
  d0 timestamp := date_trunc('day', now() at time zone tz);
  rev numeric; cost numeric; exp numeric;
begin
  select coalesce(sum(total),0), coalesce(sum(cost_total),0) into rev, cost from orders where status <> 'cancelled';
  select coalesce(sum(amount),0) into exp from expenses;
  return jsonb_build_object(
    'today',     (select coalesce(sum(total),0) from orders where status<>'cancelled' and (created_at at time zone tz) >= d0),
    'yesterday', (select coalesce(sum(total),0) from orders where status<>'cancelled' and (created_at at time zone tz) >= d0 - interval '1 day' and (created_at at time zone tz) < d0),
    'week',      (select coalesce(sum(total),0) from orders where status<>'cancelled' and (created_at at time zone tz) >= date_trunc('week', d0)),
    'month',     (select coalesce(sum(total),0) from orders where status<>'cancelled' and (created_at at time zone tz) >= date_trunc('month', d0)),
    'year',      (select coalesce(sum(total),0) from orders where status<>'cancelled' and (created_at at time zone tz) >= date_trunc('year', d0)),
    'revenue', rev, 'cost', cost, 'expenses', exp, 'profit', rev - cost - exp,
    'orders', (select count(*) from orders where status<>'cancelled'),
    'new_orders', (select count(*) from orders where status='new'),
    'customers', (select count(*) from customers),
    'products', (select count(*) from products),
    'stock_units', (select coalesce(sum(stock),0) from products),
    'stock_value', (select coalesce(sum(stock*cost_price),0) from products),
    'low_stock', (select count(*) from products where stock <= low_stock_threshold and is_active)
  );
end $$;

create or replace function sales_series(p_range text)
returns table(label text, revenue numeric, orders bigint)
language plpgsql security definer set search_path = public as $$
declare unit text; n int; fmt text; step interval; tz text := 'Asia/Tashkent';
begin
  if p_range = 'daily' then unit := 'day'; n := 30; fmt := 'DD.MM'; step := '1 day';
  elsif p_range = 'weekly' then unit := 'week'; n := 12; fmt := 'DD.MM'; step := '1 week';
  elsif p_range = 'monthly' then unit := 'month'; n := 12; fmt := 'MM.YYYY'; step := '1 month';
  elsif p_range = 'yearly' then unit := 'year'; n := 5; fmt := 'YYYY'; step := '1 year';
  else raise exception 'bad range'; end if;
  return query
  with s as (
    select generate_series(date_trunc(unit, now() at time zone tz) - (n-1) * step,
                           date_trunc(unit, now() at time zone tz), step) as d)
  select to_char(s.d, fmt), coalesce(sum(o.total),0)::numeric, count(o.id)
  from s left join orders o
    on o.status <> 'cancelled' and date_trunc(unit, o.created_at at time zone tz) = s.d
  group by s.d order by s.d;
end $$;

create or replace function finance_report(p_from date, p_to date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare tz text := 'Asia/Tashkent'; rev numeric; cost numeric; cnt bigint; exp numeric; canc bigint; deliv numeric;
begin
  select coalesce(sum(total),0), coalesce(sum(cost_total),0), count(*), coalesce(sum(delivery_fee),0)
    into rev, cost, cnt, deliv from orders
    where status <> 'cancelled' and (created_at at time zone tz)::date between p_from and p_to;
  select count(*) into canc from orders where status = 'cancelled' and (created_at at time zone tz)::date between p_from and p_to;
  select coalesce(sum(amount),0) into exp from expenses where spent_at between p_from and p_to;
  return jsonb_build_object('revenue', rev, 'cost', cost, 'expenses', exp, 'profit', rev - cost - exp,
    'orders', cnt, 'cancelled', canc, 'delivery_income', deliv,
    'avg_order', case when cnt > 0 then round(rev / cnt) else 0 end);
end $$;

-- ============================================================================
-- Funksiyalarga ruxsat: faqat service_role (server). Brauzerdan chaqirib bo‘lmaydi.
-- ============================================================================
revoke all on function create_order(text,text,text,text,text,jsonb) from public, anon, authenticated;
revoke all on function set_order_status(uuid,text) from public, anon, authenticated;
revoke all on function admin_stats() from public, anon, authenticated;
revoke all on function sales_series(text) from public, anon, authenticated;
revoke all on function finance_report(date,date) from public, anon, authenticated;
grant execute on function create_order(text,text,text,text,text,jsonb) to service_role;
grant execute on function set_order_status(uuid,text) to service_role;
grant execute on function admin_stats() to service_role;
grant execute on function sales_series(text) to service_role;
grant execute on function finance_report(date,date) to service_role;
