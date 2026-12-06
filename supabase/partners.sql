-- Run in a dedicated GymTrack Pro Supabase project.
begin;
create table public.gymtrack_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60)
);
create table public.gymtrack_shared (
  user_id uuid primary key references public.gymtrack_members(user_id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) < 2000000),
  updated_at timestamptz not null default now()
);
alter table public.gymtrack_members enable row level security;
alter table public.gymtrack_shared enable row level security;
revoke all on public.gymtrack_members, public.gymtrack_shared from public, anon, authenticated;
grant select on public.gymtrack_members to authenticated;
grant select, insert, update, delete on public.gymtrack_shared to authenticated;
create policy "Member reads own membership" on public.gymtrack_members
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Approved partners read shared results" on public.gymtrack_shared
  for select to authenticated using (
    exists (select 1 from public.gymtrack_members m where m.user_id = (select auth.uid()))
  );
create policy "Member publishes own results" on public.gymtrack_shared
  for insert to authenticated with check (
    user_id = (select auth.uid()) and exists (
      select 1 from public.gymtrack_members m where m.user_id = (select auth.uid()) and m.display_name = gymtrack_shared.display_name
    )
  );
create policy "Member updates own results" on public.gymtrack_shared
  for update to authenticated using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid()) and exists (
      select 1 from public.gymtrack_members m where m.user_id = (select auth.uid()) and m.display_name = gymtrack_shared.display_name
    )
  );
create policy "Member removes own results" on public.gymtrack_shared
  for delete to authenticated using (user_id = (select auth.uid()));
create function public.gymtrack_stamp_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger gymtrack_stamp before insert or update on public.gymtrack_shared
for each row execute function public.gymtrack_stamp_updated_at();
commit;
-- After creating the two Auth users, insert their UUIDs and names manually:
-- insert into public.gymtrack_members(user_id,display_name) values
-- ('FIRST-USER-UUID','Pete W'), ('SECOND-USER-UUID','Pete S');
-- Do not add additional members unless both users agree: all approved members
-- can read all published snapshots. No anonymous or public signup access.
