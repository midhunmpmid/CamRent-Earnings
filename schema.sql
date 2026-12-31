create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  start_date date not null,
  days int not null check (days between 1 and 365),
  rented_to text not null,
  rent numeric(12,2) not null check (rent >= 0),
  paid boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.bookings enable row level security;
create policy "own bookings" on public.bookings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.bookings to authenticated;
