-- =====================================================================
--  UPDATE SQL  (for a site that is already set up)
--  Supabase → SQL Editor → New query → paste everything → Run.
--  Adds: customer reviews + the permission that fixes "Update link preview picture".
--  Safe to run more than once.
-- =====================================================================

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
