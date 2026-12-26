-- =====================================================================
--  Mama's Crochet World — Supabase setup
--  Run this ONCE: Supabase dashboard → SQL Editor → New query → paste → Run.
--  (Safe to run again; it will not delete your data.)
-- =====================================================================

-- 1) WHO IS AN ADMIN -------------------------------------------------
--    ⚠️  Change the email below to YOUR admin email before running.
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;   -- no policies = nobody can read the list directly

insert into public.admins (email) values ('mamascrochetworld@gmail.com')
on conflict (email) do nothing;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) PUBLISHED CATALOG (products, categories, ALL website settings) ---
create table if not exists public.catalog (
  id          text primary key,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);
alter table public.catalog enable row level security;

drop policy if exists "catalog: anyone can read"  on public.catalog;
drop policy if exists "catalog: admin insert"     on public.catalog;
drop policy if exists "catalog: admin update"     on public.catalog;
drop policy if exists "catalog: admin delete"     on public.catalog;

create policy "catalog: anyone can read" on public.catalog for select using (true);
create policy "catalog: admin insert"    on public.catalog for insert to authenticated with check (public.is_admin());
create policy "catalog: admin update"    on public.catalog for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "catalog: admin delete"    on public.catalog for delete to authenticated using (public.is_admin());

grant select on public.catalog to anon, authenticated;
grant insert, update, delete on public.catalog to authenticated;

-- 3) ORDERS (a copy of every order sent through the website) ----------
create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  ref         text not null,
  status      text not null default 'new'
              check (status in ('new','confirmed','shipped','completed','cancelled')),
  customer    jsonb not null,
  items       jsonb not null,
  subtotal    integer not null default 0,
  delivery    integer not null default 0,
  total       integer not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.orders enable row level security;

drop policy if exists "orders: customers can place"  on public.orders;
drop policy if exists "orders: admin read"           on public.orders;
drop policy if exists "orders: admin update"         on public.orders;
drop policy if exists "orders: admin delete"         on public.orders;

-- visitors may only ADD a new order; they can never read other people's orders
create policy "orders: customers can place" on public.orders
  for insert to anon, authenticated
  with check (status = 'new' and char_length(ref) <= 40);
create policy "orders: admin read"   on public.orders for select to authenticated using (public.is_admin());
create policy "orders: admin update" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "orders: admin delete" on public.orders for delete to authenticated using (public.is_admin());

grant insert on public.orders to anon, authenticated;
grant select, update, delete on public.orders to authenticated;

-- 4) IMAGE STORAGE (logo, banner, product photos) ----------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 15728640,
        array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'])
on conflict (id) do update
  set public = true,
      file_size_limit = 15728640,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'];

drop policy if exists "media: admin upload" on storage.objects;
drop policy if exists "media: admin update" on storage.objects;
drop policy if exists "media: admin delete" on storage.objects;

create policy "media: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "media: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "media: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- 5) CUSTOMER REVIEWS --------------------------------------------------
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  product_id  text not null,
  name        text not null check (char_length(name) between 1 and 60),
  rating      integer not null check (rating between 1 and 5),
  comment     text not null check (char_length(comment) between 3 and 1000),
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at  timestamptz not null default now()
);
create index if not exists reviews_product_idx on public.reviews (product_id, status);
alter table public.reviews enable row level security;

drop policy if exists "reviews: anyone can send"      on public.reviews;
drop policy if exists "reviews: public sees approved" on public.reviews;
drop policy if exists "reviews: admin read"           on public.reviews;
drop policy if exists "reviews: admin update"         on public.reviews;
drop policy if exists "reviews: admin delete"         on public.reviews;

-- visitors can only ADD a review (always starts as "pending") and read APPROVED ones
create policy "reviews: anyone can send" on public.reviews
  for insert to anon, authenticated with check (status = 'pending');
create policy "reviews: public sees approved" on public.reviews
  for select to anon, authenticated using (status = 'approved');
create policy "reviews: admin read"   on public.reviews for select to authenticated using (public.is_admin());
create policy "reviews: admin update" on public.reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "reviews: admin delete" on public.reviews for delete to authenticated using (public.is_admin());

grant insert on public.reviews to anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant update, delete on public.reviews to authenticated;

-- 6) LINK-PREVIEW PICTURE FIX: replacing og/share.jpg needs the admin to be able to "see" files too
drop policy if exists "media: admin select" on storage.objects;
create policy "media: admin select" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_admin());
