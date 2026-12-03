-- Every player can add photos to a match night, as many as they like (it used to be one group photo per night).
-- days.photo_path stays the night's cover (the result card's background); the photos themselves are rows here.
-- (Safe to run more than once.)
create table if not exists day_photos (
  id bigint generated always as identity primary key,
  day_id bigint not null references days on delete cascade,
  path text not null unique,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table day_photos enable row level security;
drop policy if exists "members see" on day_photos;
create policy "members see" on day_photos for select to authenticated using (true);
drop policy if exists "players add" on day_photos;
create policy "players add" on day_photos for insert to authenticated
  with check (created_by = auth.uid() and path like 'days/' || day_id || '/%' and exists (select 1 from players where user_id = auth.uid()));
drop policy if exists "own or admin remove" on day_photos;
create policy "own or admin remove" on day_photos for delete to authenticated using (created_by = auth.uid() or is_admin());
drop policy if exists "admins move" on day_photos;   -- re-entering a past day moves its photos to the corrected day
create policy "admins move" on day_photos for update to authenticated using (is_admin()) with check (is_admin());
do $$ begin alter publication supabase_realtime add table day_photos; exception when duplicate_object or undefined_object then null; end $$;

-- the group photos so far become the first photo of their night
insert into day_photos (day_id, path, created_by, created_at)
  select id, photo_path, null, now() from days where photo_path is not null on conflict (path) do nothing;

-- files: everyone may remove the night photos they added; admins anything
drop policy if exists "photos delete" on storage.objects;
create policy "photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (is_admin() or exists (select 1 from day_photos p where p.path = objects.name and p.created_by = auth.uid())));

-- a member who deletes the last photo of a night may clear its cover (the cover only stays protected while its photo exists)
create or replace function guard_day() returns trigger language plpgsql as $$
begin
  if ((old.closed and not new.closed)                              -- reopen
      or (old.started and not new.started)                         -- reset day
      or (old.photo_path is not null and new.photo_path is null
          and exists (select 1 from day_photos where path = old.photo_path)))   -- remove a cover whose photo is still there
     and not is_admin() then
    raise exception 'Admins only';
  end if;
  if not old.started and new.started and not is_admin() and not can_start_now() then
    raise exception 'A day can only be started during the play window. Ask an admin.';
  end if;
  return new;
end $$;

create or replace function db_version() returns int language sql immutable as $$ select 20261203 $$;
