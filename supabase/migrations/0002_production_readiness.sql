-- Row Level Security, storage buckets, and supporting columns/indexes for
-- the production auth/booking/payment/gallery flows.

alter table payments add column if not exists receipt_path text;

create index if not exists bookings_client_id_idx on bookings (client_id);
create index if not exists payments_booking_id_idx on payments (booking_id);
create index if not exists gallery_albums_is_published_idx on gallery_albums (is_published);
create index if not exists expenses_booking_id_idx on expenses (booking_id);

alter table profiles enable row level security;
alter table bookings enable row level security;
alter table payments enable row level security;
alter table gallery_albums enable row level security;
alter table expenses enable row level security;

-- Server code always uses the service-role key for writes that must bypass
-- these policies (profile creation on sign-up, payment/webhook writes,
-- storage uploads). These policies cover reads made with a client's own
-- session, plus self-service profile updates.

create policy "Clients read their own profile" on profiles
  for select using (auth.uid() = id);

create policy "Admins read all profiles" on profiles
  for select using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Clients update their own profile" on profiles
  for update using (auth.uid() = id);

create policy "Clients read their own bookings" on bookings
  for select using (auth.uid() = client_id);

create policy "Admins read all bookings" on bookings
  for select using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Clients read their own payments" on payments
  for select using (
    exists (select 1 from bookings b where b.id = payments.booking_id and b.client_id = auth.uid())
  );

create policy "Admins read all payments" on payments
  for select using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Anyone can read published albums" on gallery_albums
  for select using (is_published = true);

create policy "Admins manage all albums" on gallery_albums
  for all using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Admins read expenses" on expenses
  for select using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Storage buckets: gallery covers are public, receipts stay private and are
-- only ever served through the authenticated /api/receipts/[paymentId]
-- route using the service-role key.
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;
