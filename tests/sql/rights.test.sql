-- Who may do what, as the database sees it. Any failed check aborts the run.
create function check_that(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'ASSERT FAILED: %', msg; end if; end $$;
create function must_fail(q text, expect text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if position(lower(expect) in lower(sqlerrm)) > 0 then return; end if;
    raise exception 'ASSERT FAILED: "%" failed with "%" (wanted "%")', q, sqlerrm, expect;
  end;
  raise exception 'ASSERT FAILED: expected an error from: %', q;
end $$;
create function rows_changed(q text) returns int language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; return n; end $$;
create function as_user(u uuid) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub', u::text, false); end $$;

-- accounts: the first one becomes admin; member1 claims player 2, member2 player 3 (4 and 5 stay guests)
insert into auth.users (id, email, encrypted_password, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@x.com',   extensions.crypt('adminpw1',  extensions.gen_salt('bf')), '{"username":"Admin1","player_id":"1"}'),
  ('00000000-0000-0000-0000-00000000000b', 'member@x.com',  extensions.crypt('secret1', extensions.gen_salt('bf')), '{"username":"member1","player_id":"2"}'),
  ('00000000-0000-0000-0000-00000000000c', 'member2@x.com', extensions.crypt('secret2', extensions.gen_salt('bf')), '{"username":"member2","player_id":"3"}'),
  ('00000000-0000-0000-0000-00000000000d', 'late@x.com',    extensions.crypt('secret3', extensions.gen_salt('bf')), '{"username":"latecomer","player_id":"1"}');   -- player 1 is taken -> gets a new player
select check_that((select is_admin from profiles where username = 'Admin1'), 'first account is the admin');
select check_that((select count(*) from profiles where is_admin) = 1, 'only one admin');
select check_that((select user_id from players where id = 2) = '00000000-0000-0000-0000-00000000000b', 'member1 claimed Dani');
select check_that((select count(*) from players where name = 'latecomer') = 1, 'a taken player is not claimed twice');
select check_that((select count(*) from players where user_id is null) = 2, 'two guests remain');

create temp table ids as select '00000000-0000-0000-0000-00000000000a'::uuid adm, '00000000-0000-0000-0000-00000000000b'::uuid m1, '00000000-0000-0000-0000-00000000000c'::uuid m2;
grant all on ids to authenticated, anon;

-- ================= as a member =================
update schedule set opens_minutes = 60;   -- the tests below assume Start playing opens 60 minutes before play time
set role authenticated; select as_user((select m1 from ids));
select check_that((select count(*) from players) = 6, 'members read players');
update players set avatar = 'data:ok' where id = 2;
select check_that((select avatar from players where id = 2) = 'data:ok', 'own avatar');
select must_fail($$update players set avatar = 'x' where id = 3$$, 'own avatar');
select must_fail($$update players set avatar = 'x' where id = 4$$, 'own avatar');
update players set name = 'Dani2' where id = 2;
select must_fail($$update players set name = 'X' where id = 3$$, 'change this name');   -- someone else's player
select must_fail($$update players set user_id = null where id = 2$$, 're-linked');
select must_fail($$insert into players (name, user_id) values ('Hacker', '00000000-0000-0000-0000-00000000000c')$$, 'row-level security');
insert into players (name) values ('Guest by member');
select check_that((select count(*) from players where name = 'Guest by member') = 1, 'members may add guests');
update players set active = false where name = 'Guest by member';
select check_that((select not active from players where name = 'Guest by member'), 'a member removes the guest they added today');
select must_fail($$update players set active = false where id = 4$$, 'admins only');
select must_fail($$update players set active = false where id = 4$$, 'admins only');

insert into days (player_order) values ('{1,2,3,4,5}');
select must_fail($$insert into days (player_order, started) values ('{1,2,3,4,5}', true)$$, 'row-level security');
select must_fail($$insert into matches (day_id, n, t1, t2, rest, win) values (1, 1, '{1,2}', '{3,4}', 5, 1)$$, 'row-level security');   -- day not started
select check_that(rows_changed($$update schedule set play_time = '19:00'$$) = 0, 'members cannot edit the schedule');
select check_that(can_start_now('2026-10-14 15:00Z') = false and can_start_now('2026-10-15 15:29Z') = false and can_start_now('2026-10-15 15:30Z') = true
  and can_start_now('2026-10-15 21:59Z') = true and can_start_now('2026-10-15 22:00Z') = false and can_start_now('2026-10-29 16:30Z') = true and can_start_now('2026-10-29 16:29Z') = false,
  'play window: Thursday 17:30 Berlin until midnight, also after the clocks change');
reset role; update schedule set dow = (extract(dow from now() at time zone tz)::int + 1) % 7; set role authenticated;   -- "today" is not a play day
select must_fail($$update days set started = true where id = 1$$, 'play window');

-- reactions, sign-ups
select must_fail($$insert into rsvps values ('2099-10-22', 1, 'in')$$, 'row-level security');    -- someone else's player
select must_fail($$insert into rsvps values ('2099-10-22', 4, 'in')$$, 'row-level security');    -- a guest
insert into rsvps values ('2099-10-22', 2, 'in');
update rsvps set status = 'out' where player_id = 2;
select check_that((select status from rsvps where player_id = 2) = 'out', 'own answer changed');
-- profile settings
update profiles set lang = 'ro', share_stats = false where id = (select m1 from ids);
select must_fail($$update profiles set is_admin = true where id = (select m1 from ids)$$, 'admins only');
select must_fail($$update profiles set username = 'hacker' where id = (select m1 from ids)$$, 'admins only');
select check_that(rows_changed($$update profiles set lang = 'sv' where id = (select adm from ids)$$) = 0, 'cannot change someone else''s settings');
select must_fail($$update profiles set lang = 'xx' where id = (select m1 from ids)$$, 'profiles_lang_check');
select check_that((select count(*) from admin_log) = 0, 'members cannot read the admin log');
select check_that((select count(*) from profiles) = 4, 'members see the member list');

-- ================= as the admin =================
select as_user((select adm from ids));
update days set started = true where id = 1;                                                       -- admins start any time
select must_fail($$insert into matches (day_id, n, t1, t2, rest, win) values (1, 1, '{1,2}', '{3,4}', 5, 3)$$, 'check constraint');
insert into matches (day_id, n, t1, t2, rest, win) values (1, 1, '{1,2}', '{3,4}', 5, 1), (1, 2, '{2,3}', '{4,5}', 1, 2), (1, 3, '{3,5}', '{1,4}', 2, 1);
select must_fail($$insert into matches (day_id, n, t1, t2, rest, win) values (1, 2, '{2,3}', '{4,5}', 1, 2)$$, 'duplicate key');   -- same match recorded twice
select check_that((select count(*) from matches where created_at > now() - interval '1 minute') = 3, 'matches are timestamped');
update players set active = false where id = 5;
select must_fail($$update players set avatar = 'x' where id = 4$$, 'own avatar');                       -- not even admins change someone else's avatar
insert into players (name) values ('Guest');
insert into rsvps values ('2099-10-22', 4, 'in');                                                  -- admins answer for guests
select check_that((select count(*) from rsvps) = 2, 'both answers visible');
select check_that(rows_changed($$update schedule set play_time = '19:00', tz = 'Europe/Zagreb', opens_minutes = 45$$) = 1, 'admin edits the schedule');
select must_fail($$update schedule set tz = 'Mars/Olympus'$$, 'unknown time zone');
select must_fail($$update schedule set opens_minutes = 5000$$, 'between 0 and 720');
select check_that(rows_changed($$update profiles set is_admin = true where username = 'member2'$$) = 1, 'admin promotes');
select check_that(rows_changed($$update profiles set is_admin = false where username = 'member2'$$) = 1, 'admin demotes');

-- ================= member again: undo rules, closing =================
select as_user((select m1 from ids));
select check_that(rows_changed($$delete from matches where n = 1$$) = 0, 'cannot undo an older match');
select check_that(rows_changed($$delete from matches where n = 3$$) = 1, 'undo the latest');
update days set closed = true where id = 1;                                                       -- any member may close the day
select must_fail($$update days set closed = false where id = 1$$, 'admins only');                  -- reopening is for admins
select must_fail($$update days set started = false where id = 1$$, 'admins only');
select check_that(rows_changed($$delete from days where id = 1$$) = 0, 'members cannot delete days');
insert into reactions (day_id, kind) values (1, 'fire');
select must_fail($$insert into reactions (day_id, kind, user_id) values (1, 'clap', (select adm from ids))$$, 'row-level security');
select must_fail($$insert into reactions (day_id, kind) values (1, 'fire')$$, 'duplicate key');
select must_fail($$insert into reactions (day_id, kind) values (1, 'poop')$$, 'reactions_kind_check');

select as_user((select adm from ids));
update days set photo_path = 'days/1.jpg' where id = 1; reset role; insert into day_photos (day_id, path) values (1, 'days/1.jpg'); set role authenticated; select as_user((select adm from ids));   -- an older group photo, moved over by the migration
update days set closed = true where id = 1;
select as_user((select m1 from ids));
select check_that(rows_changed($$delete from matches where n = 2$$) = 0, 'no undo once the day is closed');
select must_fail($$update days set photo_path = null where id = 1$$, 'admins only');
update days set photo_path = 'days/1.jpg' where id = 1;                                             -- retaking the photo (same path) is fine

-- ================= standings counted in the database =================
select as_user((select adm from ids));
select check_that((select wins from standings() where player_id = 1) = 1 and (select played from standings() where player_id = 1) = 1, 'standings: player 1 (1 match, 1 win)');
select check_that((select wins from standings() where player_id = 2) = 1 and (select played from standings() where player_id = 2) = 2, 'standings: player 2 (2 matches, 1 win)');
select check_that((select count(*) from standings(1)) = 5 and (select count(*) from standings(999)) = 0, 'standings per day');

-- ================= the admin log =================
select check_that((select count(*) from admin_log where action = 'delete_match') = 1, 'the undo was logged');
select check_that((select count(*) from admin_log where action = 'close_day') = 1, 'closing was logged');
select check_that((select count(*) from admin_log where action = 'remove_player' and detail ->> 'name' = 'Ciprian') = 1, 'player removal logged');
select check_that((select count(*) from admin_log where action = 'edit_schedule' and actor_name = 'Admin1') = 1, 'schedule edit logged');
select check_that((select count(*) from admin_log where action in ('make_admin', 'remove_admin')) = 2, 'role changes logged');
select check_that((select actor_name from admin_log where action = 'close_day') = 'member1', 'who did it is recorded (a member closed the day)');
select must_fail($$insert into admin_log (action) values ('forged')$$, 'row-level security');
select check_that(rows_changed($$delete from admin_log$$) = 0, 'the log cannot be edited');
-- deleting a day with matches: ONE entry carrying the match count, not one per cascaded match
delete from days where id = 1;
select check_that((select detail ->> 'matches' from admin_log where action = 'delete_day') = '2', 'day deletion logged with its match count');
select check_that((select count(*) from admin_log where action = 'delete_match') = 1, 'cascaded matches are not logged one by one');
-- accounts
select must_fail($$select delete_account((select adm from ids))$$, 'your own account');
select must_fail($$select delete_account('00000000-0000-0000-0000-0000000000ff')$$, 'no such account');
select delete_account((select m2 from ids));
select check_that((select count(*) from profiles) = 3, 'account removed');
select check_that((select user_id from players where id = 3) is null, 'its player stays, now without an account');
select check_that((select count(*) from admin_log where action = 'remove_account' and detail ->> 'username' = 'member2') = 1, 'account removal logged');
select as_user((select m1 from ids));
select must_fail($$select delete_account((select adm from ids))$$, 'admins only');

-- ================= the play calendar =================
select as_user((select adm from ids));
update schedule set tz = 'Europe/Berlin', dow = 4, play_time = '18:30', opens_minutes = 60;   -- the standard schedule again
insert into play_dates values ('2026-10-21', 'extra');                    -- an extra Wednesday
insert into play_dates values ('2026-10-22', 'cancelled');                -- the normal Thursday is off
select check_that(can_start_now('2026-10-21 15:30Z') and not can_start_now('2026-10-21 15:29Z'), 'extra day: members can start from 17:30 Berlin');
select check_that(not can_start_now('2026-10-22 16:00Z'), 'cancelled play day: members cannot start');
select check_that(can_start_now('2026-10-29 16:30Z'), 'the following Thursday is normal again');
select check_that((select count(*) from admin_log where action = 'mark_play_date') = 2, 'marking logged');
select as_user((select m1 from ids));
select must_fail($$insert into play_dates values ('2099-01-01', 'extra')$$, 'row-level security');      -- a normal play day (Thursday)
select must_fail($$insert into play_dates values ('2099-01-03', 'cancelled')$$, 'row-level security');  -- members cannot cancel
select must_fail($$insert into play_dates values ('2020-01-04', 'extra')$$, 'row-level security');      -- the past
select must_fail($$insert into play_dates (day, kind) values ('2099-01-03', 'extra')$$, 'row-level security');   -- without a time and deadline
select must_fail($$insert into play_dates (day, kind, play_time, answer_by) values ('2099-01-03', 'extra', '10:00', '2099-01-03 12:00+01')$$, 'deadline must be before');
insert into play_dates (day, kind, play_time, answer_by) values ('2099-01-03', 'extra', '10:00', '2099-01-02 20:00+01');   -- a member adds an extra Saturday game
select check_that(play_time_on('2099-01-03') = '10:00' and rsvp_open('2099-01-03', '2099-01-02 18:59Z') and not rsvp_open('2099-01-03', '2099-01-02 19:01Z'), 'the extra game has its own time and deadline');
select check_that(rows_changed($$delete from play_dates where day = '2026-10-21'$$) = 0, 'members cannot remove someone else''s extra day');
select check_that(rows_changed($$update play_dates set called_off = true where day = '2099-01-03'$$) = 1, 'the member calls off their extra game');
select check_that(not is_play_date('2099-01-03') and exists (select 1 from play_dates where day = '2099-01-03'), 'a called-off extra game is no play day but stays booked');
select check_that(rows_changed($$update play_dates set called_off = true where day = '2026-10-21'$$) = 0, 'members cannot call off someone else''s extra game');
select check_that(rows_changed($$delete from play_dates where day = '2099-01-03'$$) = 1, 'members remove their own extra game');
select check_that(rows_changed($$delete from play_dates$$) = 0, 'members cannot clear marks');
select check_that((select count(*) from play_dates) = 2, 'members can read the calendar');
-- sign-up window (18:30 game, answers close 120 min before = 16:30 Berlin): members cannot answer for a day that is over, admins can
select check_that(rsvp_open('2026-10-22', '2026-10-22 14:29Z') and not rsvp_open('2026-10-22', '2026-10-22 14:31Z'), 'answers close at 16:30 on the play day');
select check_that(rsvp_open('2026-10-29', '2026-10-22 20:00Z') and not rsvp_open('2026-10-21', '2026-10-22 12:00Z'), 'later days stay open, past days are closed');
select must_fail($$insert into rsvps values ('2020-01-01', 2, 'in')$$, 'Answers are closed');
-- too late: the member asks the admins to open it (only for themselves, and cannot open it themselves)
insert into rsvp_unlocks (day_date, player_id) values ('2020-01-01', 2);
select must_fail($$insert into rsvp_unlocks (day_date, player_id, opened) values ('2020-01-02', 2, true)$$, 'row-level security');
select must_fail($$insert into rsvp_unlocks (day_date, player_id) values ('2020-01-01', 3)$$, 'row-level security');
select check_that(rows_changed($$update rsvp_unlocks set opened = true$$) = 0, 'members cannot open it themselves');
select must_fail($$insert into rsvps values ('2020-01-01', 2, 'in')$$, 'Answers are closed');
select as_user((select adm from ids));
insert into rsvps values ('2020-01-01', 4, 'in');
select check_that(true, 'admins may answer after the deadline');
select check_that(rows_changed($$update rsvp_unlocks set opened = true where day_date = '2020-01-01' and player_id = 2$$) = 1, 'admins open it');
select as_user((select m1 from ids));
insert into rsvps values ('2020-01-01', 2, 'out');                                                   -- now the member answers themselves
select must_fail($$insert into rsvps values ('2020-01-02', 2, 'in')$$, 'Answers are closed');           -- only for that day
select must_fail($$insert into rsvps values ('2099-02-01', 3, 'in')$$, 'row-level security');           -- and never for someone else, even while answers are open
select as_user((select adm from ids));
select must_fail($$update schedule set rsvp_hide_minutes = 200$$, 'cannot be hidden before');
select must_fail($$update schedule set rsvp_until_minutes = 5000$$, 'between 0 and 1440');
-- windows that reach back past midnight (a 00:30 game that opens 60 minutes before, on Wednesday evening Berlin)
update schedule set play_time = '00:30', opens_minutes = 60, rsvp_until_minutes = 120, rsvp_hide_minutes = 90;
select check_that(can_start_now('2026-10-28 22:35Z') and not can_start_now('2026-10-28 22:25Z'), 'opening the evening before a 00:30 game');
select check_that(rsvp_open('2026-10-29', '2026-10-28 21:20Z') and not rsvp_open('2026-10-29', '2026-10-28 21:40Z'), 'answers close at 22:30 the evening before');
update schedule set play_time = '18:30', opens_minutes = 60;
select check_that(db_version() >= 20261029, 'db_version reports the newest migration');
-- receipts: members add their own, read all, delete only their own (admins any)
select as_user((select m1 from ids));
insert into receipts (note, amount, photo_path) values ('extra court', 24, 'receipts/a.jpg');
select must_fail($$insert into receipts (note, created_by) values ('x', (select adm from ids))$$, 'row-level security');
select as_user((select m2 from ids));
select check_that((select count(*) from receipts) = 1, 'members read receipts');
select check_that(rows_changed($$delete from receipts$$) = 0, 'members cannot delete someone else''s receipt');
select as_user((select adm from ids));
select check_that(rows_changed($$delete from receipts$$) = 1, 'admins delete any receipt');
-- usage counters: everyone adds to their own through track(), only admins read them
select as_user((select m1 from ids));
select track('play'); select track('play'); select track('stats');
select check_that((select count(*) from usage) = 0, 'members cannot read usage');
select must_fail($$insert into usage (user_id, day, hour, what) values ((select adm from ids), current_date, 1, 'x')$$, 'row-level security');
select as_user((select adm from ids));
select check_that((select n from usage where what = 'play') = 2 and (select count(*) from usage) = 2, 'admins read the counts');
delete from play_dates where day = '2026-10-22';
select check_that((select count(*) from admin_log where action = 'clear_play_date') = 2, 'clearing logged (the member''s own extra game and the admin''s)');
select must_fail($$insert into play_dates values ('2026-10-24', 'party')$$, 'check constraint');

-- play-day notifications: members register their phone, only the server hands out reminders, once per kind, to people who have not answered
select as_user((select m1 from ids)); select save_push('https://push/e1', 'k1', 'a1');
select as_user((select adm from ids)); select save_push('https://push/e2', 'k2', 'a2');
select drop_push('https://push/e1');                                                                   -- not the admin's phone: nothing happens
select check_that((select count(*) from push_subs) = 0, 'members cannot read the subscriptions');
select must_fail($$select * from claim_reminders()$$, 'permission denied');
reset role;
select check_that((select count(*) from push_subs) = 2, 'both phones registered');
update schedule set tz = 'UTC', dow = 4, play_time = '18:00', rsvp_until_minutes = 120, remind_minutes = 240;   -- 2099-01-01 is a Thursday
insert into rsvps (day_date, player_id, status) select '2099-01-01', id, 'in' from players where user_id = (select adm from ids);   -- the admin already answered
select check_that((select count(*) from claim_reminders('2099-01-01 13:55+00')) = 0, 'nothing before 14:00');
select check_that((select string_agg(endpoint || ' ' || kind || ' ' || play, ',') from claim_reminders('2099-01-01 14:05+00')) = 'https://push/e1 day 18:00', 'at 14:00 the people without an answer get the play-day reminder');
select check_that((select count(*) from claim_reminders('2099-01-01 14:10+00')) = 0, 'only once');
select check_that((select string_agg(kind, ',') from claim_reminders('2099-01-01 15:35+00')) = 'last', 'last call 30 minutes before the answers close');
delete from push_sent;
select check_that((select count(*) from claim_reminders('2099-01-01 16:05+00')) = 0, 'nothing once the answers are closed');
select check_that((select count(*) from claim_reminders('2099-01-02 14:05+00')) = 0, 'nothing on other days');
update schedule set remind_minutes = 0;
select check_that((select count(*) from claim_reminders('2099-01-01 14:05+00')) = 0, 'reminders can be turned off');
set role authenticated; select as_user((select m1 from ids)); select drop_push('https://push/e1'); reset role;
select check_that((select count(*) from push_subs) = 1, 'members remove their own phone');
-- a new start time for an extra game: the players who are in get told once (not whoever changed it); only the server may ask
insert into play_dates (day, kind, play_time, answer_by, created_by) values ('2099-01-09', 'extra', '19:00', '2099-01-09 10:00+00', (select m1 from ids));
insert into rsvps (day_date, player_id, status) select '2099-01-09', id, 'in' from players where user_id = (select adm from ids);
select check_that((select count(*) from claim_moved('2099-01-09')) = 0, 'nothing to tell before the time changes');
update play_dates set play_time = '20:00', time_was = '19:00' where day = '2099-01-09';
select check_that((select string_agg(endpoint || ' ' || kind || ' ' || play || ' ' || was, ',') from claim_moved('2099-01-09', (select m1 from ids))) = 'https://push/e2 moved 20:00 19:00', 'the player who is in hears about the new time');
select check_that((select count(*) from claim_moved('2099-01-09')) = 0, 'only once per change');
update play_dates set play_time = '21:00', time_was = '20:00' where day = '2099-01-09';
select check_that((select count(*) from claim_moved('2099-01-09', (select adm from ids))) = 0, 'not the one who changed it');
set role authenticated; select as_user((select m1 from ids)); select must_fail($$select * from claim_moved('2099-01-09')$$, 'permission denied'); reset role;

-- chat: members write as themselves, the app adds its own notes, own messages (or admins) can be removed, notifications go out once
set role authenticated; select as_user((select m1 from ids));
insert into chat (body) values ('hi all');
select must_fail($$insert into chat (user_id, body) values ((select adm from ids), 'fake')$$, 'row-level security');
select must_fail($$insert into chat (event) values ('{"type":"closed"}')$$, 'row-level security');
select must_fail($$insert into chat (body) values ('   ')$$, 'check constraint');
insert into chat_reactions (msg_id, emoji) select id, '👍' from chat where body = 'hi all';
select must_fail($$insert into chat_reactions (msg_id, user_id, emoji) select id, (select adm from ids), '👍' from chat where body = 'hi all'$$, 'row-level security');
insert into rsvps (day_date, player_id, status) values ('2099-01-08', 2, 'in');
select check_that((select event->>'who' from chat where event->>'type' = 'rsvp' order by id desc limit 1) = 'Dani2', 'an answer shows up in the chat');
select check_that(exists (select 1 from chat where event->>'type' = 'closed') and exists (select 1 from chat where event->>'type' = 'extra'), 'closed days and extra games show up too');
select as_user((select adm from ids));
select check_that(rows_changed($$update profiles set chat_push = true where id = auth.uid()$$) = 1, 'everyone switches chat notifications themselves');
reset role;
select check_that((select count(*) from claim_chat((select id from chat where body = 'hi all'))) = 1, 'the admin''s phone hears about member1''s message');
select check_that((select count(*) from claim_chat((select id from chat where body = 'hi all'))) = 0, 'only once');
set role authenticated; select as_user((select adm from ids));
insert into chat (body) values ('admin here');
select as_user((select m1 from ids));
select check_that(rows_changed($$delete from chat where body = 'admin here'$$) = 0, 'members cannot delete other people''s messages');
select check_that(rows_changed($$delete from chat where body = 'hi all'$$) = 1, 'members delete their own');
select must_fail($$select * from claim_chat(1)$$, 'permission denied');
select as_user((select adm from ids));
select check_that(rows_changed($$delete from chat where body = 'admin here'$$) = 1, 'admins delete any message');
reset role;

-- merging two players who are the same person (a new account instead of the old player): admins only, all history moves over
reset role;
insert into days (date, player_order, mode, started, closed) values ('2099-02-01', '{4,3,1,2,9}', 5, true, true), ('2099-02-08', '{6,3,1,2,9}', 5, true, true);
insert into matches (day_id, n, t1, t2, rest, win) select id, 1, '{4,3}', '{1,2}', 9, 1 from days where date = '2099-02-01';
insert into matches (day_id, n, t1, t2, rest, win) select id, 1, '{6,3}', '{1,2}', 9, 2 from days where date = '2099-02-08';
insert into rsvps (day_date, player_id, status) values ('2099-02-15', 6, 'in');
set role authenticated; select as_user((select m1 from ids));
select must_fail($$select merge_players(4, 6)$$, 'admins only');
select as_user((select adm from ids));
select must_fail($$select merge_players(1, 2)$$, 'both players have an account');
select must_fail($$select merge_players(4, 9)$$, 'same match');
select merge_players(4, 6);
select check_that(not exists (select 1 from players where id = 6), 'the duplicate is gone');
select check_that((select user_id from players where id = 4) = '00000000-0000-0000-0000-00000000000d', 'the account moved to the old player');
select check_that((select count(*) from matches where 4 = any(t1) or 4 = any(t2)) = 2 and not exists (select 1 from matches where 6 = any(t1 || t2) or rest = 6), 'both matches are now the old player''s');
select check_that((select player_order from days where date = '2099-02-08') = '{4,3,1,2,9}', 'line-ups follow');
select check_that((select player_id from rsvps where day_date = '2099-02-15') = 4, 'answers follow');
select check_that(exists (select 1 from admin_log where action = 'merge_players'), 'the merge is in the activity log');
reset role;

-- video tips: everyone reads, only admins add or remove
set role authenticated; select as_user((select adm from ids));
insert into tips (url, title, topic) values ('https://youtu.be/abc', 'Backhand clear', 'smash');
select must_fail($$insert into tips (url, title) values ('javascript:alert(1)', 'x')$$, 'check constraint');
insert into tips (video_path, title) values ('tips/clip.mp4', 'Footwork drill');
select must_fail($$insert into tips (title) values ('nothing')$$, 'check constraint');
select as_user((select m1 from ids));
select check_that((select count(*) from tips) = 2, 'members see the tips');
select must_fail($$insert into storage.objects (bucket_id, name) values ('photos', 'tips/x.mp4')$$, 'row-level security');
select must_fail($$insert into tips (url, title) values ('https://youtu.be/x', 'mine')$$, 'row-level security');
select check_that(rows_changed($$delete from tips$$) = 0, 'members cannot remove tips');
reset role;

-- the big profile photo for the cards: only your own (member1 is player 2)
set role authenticated; select as_user((select m1 from ids));
insert into storage.objects (bucket_id, name) values ('photos', 'avatars/p2.jpg');
select must_fail($$insert into storage.objects (bucket_id, name) values ('photos', 'avatars/p1.jpg')$$, 'row-level security');
select as_user((select adm from ids)); insert into storage.objects (bucket_id, name) values ('photos', 'avatars/p9.jpg'); select as_user((select m1 from ids));   -- admins may (moving a photo when merging)
select must_fail($$insert into storage.objects (bucket_id, name) values ('photos', 'bg/play.jpg')$$, 'row-level security');
insert into storage.objects (bucket_id, name) values ('photos', 'days/5.jpg');
reset role;

-- ================= logged out (anon) =================
reset role; set role anon;
select check_that((select count(*) from players) = 0 and (select count(*) from profiles) = 0 and (select count(*) from matches) = 0, 'nothing readable when logged out');
select must_fail($$select * from auth.users$$, 'permission denied');
select must_fail($$select email_for_username('member1')$$, 'does not exist');                       -- the leaky function is gone
select check_that(username_taken('MEMBER1') and not username_taken('nobody'), 'username check');
select check_that((select count(*) from unclaimed_players()) >= 1, 'sign-up can list unclaimed players');

-- login by username: the email is only released for the right password, wrong guesses are throttled
select check_that(login_email('member1', 'secret1') = 'member@x.com', 'right password releases the email');
select check_that(login_email('MEMBER1 ', 'secret1') = 'member@x.com', 'case and spaces do not matter');
select check_that(login_email('member1', 'wrong') is null, 'wrong password gives nothing');
select check_that(login_email('nobody', 'secret1') is null, 'unknown user gives the same nothing');
select login_email('member1', 'secret1');                                                           -- a correct login resets the counter
select login_email('member1', 'bad1'); select login_email('member1', 'bad2'); select login_email('member1', 'bad3'); select login_email('member1', 'bad4'); select login_email('member1', 'bad5');
select must_fail($$select login_email('member1', 'secret1')$$, 'too many attempts');                -- locked, even with the right password
select check_that(login_email('Admin1', 'adminpw1') = 'admin@x.com', 'other usernames are not affected');
select check_that((select count(*) from login_attempts) = 0, 'the attempts table is invisible to visitors (it has rows)');
reset role;
update login_attempts set since = now() - interval '16 minutes';
set role anon;
select check_that(login_email('member1', 'secret1') = 'member@x.com', 'the lock expires after 15 minutes');
reset role;
-- ================= recording and confirming results; fixing a closed day =================
-- accounts left here: Admin1 (player 1), member1 (player 2) and the latecomer; Kid is a guest
insert into players (name) values ('Kid');
insert into days (date, player_order, mode, started) select '2099-03-04', array[1, 2, (select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), (select id from players where name = 'Kid')], 5, true;
set role authenticated; select as_user((select m1 from ids));
select must_fail($$insert into matches (day_id, n, t1, t2, rest, win) select id, 1, array[2, (select id from players where name = 'Kid')], array[1, 5], (select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), 1 from days where date = '2099-03-04'$$, 'resting player records');   -- the latecomer rests, not member1
insert into matches (day_id, n, t1, t2, rest, win, confirm_player, confirmed) select id, 1, array[1, (select id from players where name = 'Kid')], array[(select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), 5], 2, 1, (select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), true from days where date = '2099-03-04';   -- member1 rests: records
select check_that((select not m.confirmed and m.created_by = (select m1 from ids) from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 1), 'waits for confirmation (whatever the app sends), recorder kept');
select must_fail($$select confirm_match((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 1), true)$$, 'next resting player confirms');   -- not the recorder
insert into matches (day_id, n, t1, t2, rest, win) select id, 2, array[1, 2], array[(select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), 5], (select id from players where name = 'Kid'), 2 from days where date = '2099-03-04';   -- a guest rests: any player of the night records
select as_user('00000000-0000-0000-0000-00000000000d');
select confirm_match((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 1), false);   -- the latecomer rests next: the other team won
select check_that((select m.confirmed and m.win = 2 from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 1), 'confirmed, with the winner swapped');
select must_fail($$select propose_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2))$$, 'Admins only');
select as_user((select adm from ids));
select must_fail($$select propose_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2))$$, 'Close the day first');
insert into matches (day_id, n, t1, t2, rest, win) select id, 3, array[1, (select id from players where name = 'Kid')], array[2, 5], null, 1 from days where date = '2099-03-04';   -- the admin's team won
update days set closed = true where date = '2099-03-04';
select propose_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2));   -- team 2 (the latecomer and 5) won; the admin says team 1 did
select must_fail($$select answer_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2), true)$$, 'team that would lose');   -- the admin was not on that team
select as_user((select m1 from ids));
select must_fail($$select answer_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2), true)$$, 'team that would lose');   -- member1 would win: cannot confirm
select as_user('00000000-0000-0000-0000-00000000000d');
select answer_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2), true);   -- the latecomer would lose: confirms
select check_that((select m.win = 1 and m.fix_win is null from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 2), 'the change went through');
select check_that(rows_changed($$update matches set win = 2$$) = 0, 'nobody edits matches directly');
select as_user((select adm from ids));
select propose_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 3)); select answer_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 3), true);   -- the admin played on the team that now loses: may confirm their own proposal
select check_that((select m.win = 2 from matches m join days d on d.id = m.day_id where d.date = '2099-03-04' and m.n = 3), 'a proposing admin on the losing team confirms');
reset role;
select check_that((select count(*) from admin_log where action = 'fix_match') = 2, 'the changes are logged');

-- ================= playing in 3; settling old matches the day after =================
insert into days (date, player_order, mode, started) select '2099-03-05', array[1, 2, (select id from players where user_id = '00000000-0000-0000-0000-00000000000d')], 3, true;
set role authenticated; select as_user((select m1 from ids));
insert into matches (day_id, n, t1, t2, rest, win, confirmed) select id, 1, array[1], array[(select id from players where user_id = '00000000-0000-0000-0000-00000000000d')], 2, 1, false from days where date = '2099-03-05';   -- member1 rests, but in 3 anyone of tonight records
insert into matches (day_id, n, t1, t2, rest, win) select id, 2, array[1], array[2], (select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), 2 from days where date = '2099-03-05';   -- the latecomer (an account) rests: still anyone of tonight records
select check_that((select bool_and(m.confirmed and m.confirm_player is null) from matches m join days d on d.id = m.day_id where d.date = '2099-03-05'), 'playing in 3: recorded by anyone of tonight, nothing to confirm');
reset role;
insert into days (date, player_order, mode, started) select '2000-01-06', array[1, 2, (select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), (select id from players where name = 'Kid')], 4, true;   -- an old day nobody closed
set role authenticated; select as_user((select adm from ids));
insert into matches (day_id, n, t1, t2, rest, win, confirmed) select id, 1, array[1, 2], array[(select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), (select id from players where name = 'Kid')], null, 1, false from days where date = '2000-01-06';
select confirm_match((select m.id from matches m join days d on d.id = m.day_id where d.date = '2000-01-06' and m.n = 1), true);   -- the admin settles a match they recorded themselves
select check_that((select m.confirmed from matches m join days d on d.id = m.day_id where d.date = '2000-01-06' and m.n = 1), 'an admin confirms what is left over');
select propose_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = '2000-01-06' and m.n = 1));   -- the day after, without closing the day
select check_that((select m.fix_win = 2 from matches m join days d on d.id = m.day_id where d.date = '2000-01-06' and m.n = 1), 'a winner can be changed the day after, even if the day was not closed');
reset role;

-- ================= photos of a night: every player adds them; their own player or an admin removes them =================
insert into days (date, player_order, mode, started, closed) select '2099-03-06', array[1, 2], 2, true, true;
set role authenticated; select as_user((select m1 from ids));
insert into storage.objects (bucket_id, name) select 'photos', 'days/' || id || '/a.jpg' from days where date = '2099-03-06';
insert into day_photos (day_id, path) select id, 'days/' || id || '/a.jpg' from days where date = '2099-03-06';   -- a member adds a photo
select must_fail($$insert into day_photos (day_id, path) select id, 'days/1/x.jpg' from days where date = '2099-03-06'$$, 'row-level security');   -- under another night's folder
update days set photo_path = (select path from day_photos order by id desc limit 1) where date = '2099-03-06';   -- it becomes the cover
select as_user((select adm from ids));
insert into storage.objects (bucket_id, name) select 'photos', 'days/' || id || '/b.jpg' from days where date = '2099-03-06';
insert into day_photos (day_id, path) select id, 'days/' || id || '/b.jpg' from days where date = '2099-03-06';   -- the admin adds one too
select as_user((select m1 from ids));
select check_that(rows_changed($$delete from day_photos where path like '%/b.jpg'$$) = 0, 'a member cannot remove someone else''s photo');
select check_that(rows_changed($$delete from storage.objects where name like 'days/%/b.jpg'$$) = 0, '...nor its file');
select must_fail($$update days set photo_path = null where date = '2099-03-06'$$, 'Admins only');   -- the cover's photo is still there
select check_that(rows_changed($$delete from storage.objects where name like 'days/%/a.jpg'$$) = 1, 'a member removes the file of their own photo');
select check_that(rows_changed($$delete from day_photos where path like '%/a.jpg'$$) = 1, '...and the photo');
update days set photo_path = null where date = '2099-03-06';   -- then the cover may go
select check_that((select photo_path is null from days where date = '2099-03-06'), 'the cover of a deleted photo can be cleared');
reset role;

-- ================= a stand-in host runs one match day, on that day only =================
insert into days (date, player_order, mode, started) select local_today(), array[1, 2, (select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), (select id from players where name = 'Kid')], 4, false;
insert into days (date, player_order, mode, started) select local_today() + 7, array[1, 2], 2, false;
set role authenticated; select as_user((select m1 from ids));
select must_fail($$insert into day_hosts (day_date, user_id) values (local_today(), (select m1 from ids))$$, 'row-level security');   -- only admins hand it over
select as_user((select adm from ids));
insert into day_hosts (day_date, user_id) values (local_today(), (select m1 from ids)), (local_today() + 7, (select m1 from ids));
select as_user((select m1 from ids));
update days set started = true where date = local_today();   -- at any time, like an admin
select check_that((select started from days where date = local_today()), 'the host starts their day');
insert into matches (day_id, n, t1, t2, rest, win) select id, 1, array[(select id from players where user_id = '00000000-0000-0000-0000-00000000000d'), (select id from players where name = 'Kid')], array[1, 2], null, 2 from days where date = local_today();
select confirm_match((select m.id from matches m join days d on d.id = m.day_id where d.date = local_today() and m.n = 1), true);   -- recorded it themselves and confirms it
select check_that((select m.confirmed from matches m join days d on d.id = m.day_id where d.date = local_today() and m.n = 1), 'the host confirms any match of their day');
insert into rsvps (day_date, player_id, status) values (local_today(), 1, 'in');   -- answers for someone else (the admin)
select check_that((select count(*) from rsvps where day_date = local_today() and player_id = 1) = 1, 'the host answers the sign-up for others');
insert into play_dates (day, kind) values (local_today(), 'cancelled');
delete from play_dates where day = local_today();   -- cancels the night and takes it back
update days set closed = true where date = local_today(); update days set closed = false where date = local_today();   -- closes and reopens
select check_that(not (select closed from days where date = local_today()), 'the host reopens their day');
select must_fail($$update days set started = true where date = local_today() + 7$$, 'play window');   -- next week's day: not yet their day
select must_fail($$insert into play_dates (day, kind) values (local_today() + 7, 'cancelled')$$, 'row-level security');
select check_that(rows_changed($$delete from days where date = local_today()$$) = 0, 'no admin powers beyond the night (deleting a day)');
select must_fail($$select propose_fix((select m.id from matches m join days d on d.id = m.day_id where d.date = local_today() and m.n = 1))$$, 'Admins only');
reset role;

select 'sql rights tests ok' as result;
