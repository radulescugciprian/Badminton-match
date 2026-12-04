-- A stand-in host: when the admin does not play, they hand one member the running of one match day.
-- For that date only (the play day in the schedule's time zone) the host may, like an admin:
--   run the night: start it at any time, arrange the line-up, record/undo/confirm any match, short-on-time, close / reopen / reset it;
--   manage the sign-up: answer for others and guests, open it for someone who missed the deadline, reset the answers;
--   move or cancel the night: cancel a regular night, call off or move an extra game (with the usual notification).
-- Nothing else: no settings, members, photos of others, other days or admin tools. Everything they do is logged as before.
-- (Safe to run more than once.)
create table if not exists day_hosts (
  day_date date primary key,
  user_id uuid not null,
  granted_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
alter table day_hosts enable row level security;
drop policy if exists "members see" on day_hosts;
create policy "members see" on day_hosts for select to authenticated using (true);
drop policy if exists "admins hand over" on day_hosts;
create policy "admins hand over" on day_hosts for all to authenticated using (is_admin()) with check (is_admin());
do $$ begin alter publication supabase_realtime add table day_hosts; exception when duplicate_object or undefined_object then null; end $$;

create or replace function local_today() returns date language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce((select tz from schedule limit 1), 'Europe/Berlin'))::date
$$;
-- true for the stand-in host of date d, on that date only
create or replace function hosts(d date) returns boolean language sql stable security definer set search_path = public as $$
  select d is not null and d = local_today() and exists (select 1 from day_hosts h where h.day_date = d and h.user_id = auth.uid())
$$;
create or replace function hosts_day(dayid bigint) returns boolean language sql stable security definer set search_path = public as $$
  select hosts((select date from days where id = dayid))
$$;
revoke execute on function hosts(date), hosts_day(bigint) from public, anon;
grant execute on function hosts(date), hosts_day(bigint), local_today() to authenticated;

-- running the night
create or replace function guard_day() returns trigger language plpgsql as $$
begin
  if ((old.closed and not new.closed)                              -- reopen
      or (old.started and not new.started)                         -- reset day
      or (old.photo_path is not null and new.photo_path is null
          and exists (select 1 from day_photos where path = old.photo_path)))   -- remove a cover whose photo is still there
     and not is_admin() and not (hosts(old.date) and old.photo_path is not distinct from new.photo_path) then
    raise exception 'Admins only';
  end if;
  if not old.started and new.started and not is_admin() and not hosts(old.date) and not can_start_now() then
    raise exception 'A day can only be started during the play window. Ask an admin.';
  end if;
  return new;
end $$;

create or replace function guard_match() returns trigger language plpgsql security definer set search_path = public as $$
declare boss boolean := is_admin() or hosts_day(new.day_id);
begin
  new.created_by := auth.uid();
  if (select mode from days where id = new.day_id) = 3 then
    if not boss and not plays_tonight(new.day_id, new.t1 || new.t2) then raise exception 'A player of tonight records this match'; end if;
    new.confirmed := true; new.confirm_player := null; new.fix_win := null;
    return new;
  end if;
  if not boss then
    new.confirmed := false; new.fix_win := null;
    if not is_or_stands_in(new.rest, new.day_id, new.t1 || new.t2) then raise exception 'The resting player records this match'; end if;
  end if;
  return new;
end $$;

create or replace function confirm_match(mid bigint, ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = mid;
  if m.id is null or m.confirmed then return; end if;
  if not is_admin() and not hosts_day(m.day_id) and (m.created_by = auth.uid() or not is_or_stands_in(m.confirm_player, m.day_id, m.t1 || m.t2)) then
    raise exception 'The next resting player confirms this match';
  end if;
  update matches set confirmed = true, confirmed_by = auth.uid(), win = case when ok then win else 3 - win end where id = mid;
  if not ok then perform log_action('swap_winner', jsonb_build_object('date', (select date from days where id = m.day_id), 'n', m.n)); end if;
end $$;

drop policy if exists "undo or admin" on matches;
create policy "undo or admin" on matches for delete to authenticated using (
  is_admin() or hosts_day(day_id) or (
    n = (select max(m.n) from matches m where m.day_id = matches.day_id)
    and exists (select 1 from days d where d.id = day_id and not d.closed)));

-- the sign-up of that day
drop policy if exists "own or admin writes" on rsvps;
create policy "own or admin writes" on rsvps for all to authenticated
  using (hosts(day_date) or exists (select 1 from players p where p.id = player_id and (p.user_id = auth.uid() or is_admin())))
  with check (hosts(day_date) or exists (select 1 from players p where p.id = player_id and (p.user_id = auth.uid() or is_admin())));
create or replace function guard_rsvp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() and not hosts(coalesce(new.day_date, old.day_date)) and not rsvp_open(coalesce(new.day_date, old.day_date))
     and not exists (select 1 from rsvp_unlocks u where u.day_date = coalesce(new.day_date, old.day_date)
                     and u.player_id = coalesce(new.player_id, old.player_id) and u.opened) then
    raise exception 'Answers are closed';
  end if;
  return coalesce(new, old);
end $$;
drop policy if exists "own or admin read" on rsvp_unlocks;
create policy "own or admin read" on rsvp_unlocks for select to authenticated
  using (is_admin() or hosts(day_date) or exists (select 1 from players p where p.id = player_id and p.user_id = auth.uid()));
drop policy if exists "admins open" on rsvp_unlocks;
create policy "admins open" on rsvp_unlocks for update to authenticated using (is_admin() or hosts(day_date)) with check (is_admin() or hosts(day_date));
drop policy if exists "own or admin remove" on rsvp_unlocks;
create policy "own or admin remove" on rsvp_unlocks for delete to authenticated
  using (is_admin() or hosts(day_date) or exists (select 1 from players p where p.id = player_id and p.user_id = auth.uid()));

-- moving or cancelling that night
drop policy if exists "host marks its day" on play_dates;
create policy "host marks its day" on play_dates for all to authenticated using (hosts(day)) with check (hosts(day));

create or replace function db_version() returns int language sql immutable as $$ select 20261204 $$;
