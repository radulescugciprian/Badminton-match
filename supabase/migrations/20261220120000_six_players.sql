-- Six players: three pairs play a mini round-robin, then new partners (the app works out who plays; see C6 in js/data.js).
-- Its matches name no resting player: a pair rests, and either of them records (the app keeps it to that pair).
-- (Safe to run more than once.)
alter table days drop constraint if exists days_mode_check;
alter table days add constraint days_mode_check check (mode between 2 and 6);

create or replace function db_version() returns int language sql immutable as $$ select 20261220 $$;
