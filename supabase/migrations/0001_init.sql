-- BramHacks 2027 platform schema for Supabase (Postgres 15+), region Canada (Central).
-- Mirrors the rules in lib/engine.ts so the demo behaviour carries over.

create extension if not exists pgcrypto;

create type app_role as enum ('participant', 'organizer', 'judge', 'mentor', 'door');
create type person_status as enum ('applied', 'invited', 'confirmed', 'declined', 'expired', 'waitlisted', 'withdrawn');

create table settings (
  id boolean primary key default true check (id),
  capacity int not null default 400,
  team_min int not null default 3,
  team_max int not null default 5,
  rsvp_hours int not null default 72,
  apps_close timestamptz not null default '2027-02-01 23:59-05',
  team_lock_at timestamptz not null default '2027-03-12 23:00-05',
  submit_by timestamptz not null default '2027-03-14 12:00-04',
  judging_locks_at timestamptz not null default '2027-03-14 14:30-04',
  teams_locked_manually boolean not null default false,
  judging_closed boolean not null default false
);
insert into settings default values;

create table staff (
  user_id uuid primary key references auth.users on delete cascade,
  role app_role not null check (role <> 'participant'),
  name text not null,
  org text,
  skills text[] not null default '{}',
  on_shift boolean not null default false,
  briefed boolean not null default false
);

create table people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null,
  code text unique not null default ('BH27-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4))),
  first text not null, last text not null, pronouns text not null default '',
  email text unique not null, phone text not null default '',
  sms_consent boolean not null default false, photo_consent boolean not null default false,
  age18 boolean not null, guardian_name text,
  level text not null, school text not null default '', city text not null default '',
  skills text[] not null default '{}', missions text[] not null default '{}',
  first_hackathon boolean not null default false, answer text not null default '',
  dietary text not null default '', access text not null default '', shirt text not null default '',
  status person_status not null default 'applied',
  score smallint not null default 0 check (score between 0 and 5),
  wave int, invited_at timestamptz, rsvp_by timestamptz, responded_at timestamptz,
  waitlist_pos int, refilled boolean not null default false,
  team_id uuid, looking_for_team boolean not null default true, bio text not null default '',
  checked_in_at timestamptz, badge_printed_at timestamptz,
  applied_at timestamptz not null default now(),
  constraint sms_needs_phone check (not sms_consent or phone <> ''),
  constraint minor_needs_guardian check (age18 or guardian_name is not null)
);

create table waves (n serial primary key, size int not null, sent_at timestamptz not null default now(), rsvp_hours int not null);

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, mission text not null,
  captain_id uuid not null references people(id),
  open boolean not null default true, looking_for text[] not null default '{}',
  table_no text, join_code text unique not null default upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6)),
  created_at timestamptz not null default now()
);
alter table people add constraint people_team_fk foreign key (team_id) references teams(id) on delete set null;

create table chat (id bigserial primary key, team_id uuid not null references teams on delete cascade, author_id uuid references people(id), body text not null check (length(body) <= 2000), at timestamptz not null default now());
create table announcements (id bigserial primary key, title text not null, body text not null, audience text not null default 'everyone', pinned boolean not null default false, author text not null, at timestamptz not null default now());
create table questions (id bigserial primary key, author_id uuid references people(id), body text not null, answer text, answered_by text, answered_at timestamptz, at timestamptz not null default now());
create table question_votes (question_id bigint references questions on delete cascade, person_id uuid references people on delete cascade, primary key (question_id, person_id));

create table outbox (
  id bigserial primary key, person_id uuid references people on delete cascade,
  template text not null, channel text not null check (channel in ('email', 'sms')),
  subject text, body text not null, status text not null default 'queued', provider_id text,
  queued_at timestamptz not null default now(), sent_at timestamptz
);

create table submissions (
  team_id uuid primary key references teams on delete cascade,
  title text not null, tagline text not null default '',
  repo text not null check (repo ~ '^https://'), video text not null check (video ~ '^https://'),
  deck_path text, built_with text[] not null default '{}', submitted_at timestamptz not null default now()
);
create table assignments (judge_id uuid references staff(user_id) on delete cascade, team_id uuid references teams on delete cascade, primary key (judge_id, team_id));
create table scores (
  judge_id uuid references staff(user_id), team_id uuid references teams on delete cascade,
  marks jsonb not null, note text not null default '', locked_at timestamptz not null default now(),
  primary key (judge_id, team_id)
);
create table slots (id bigserial primary key, mentor_id uuid not null references staff(user_id) on delete cascade, start_at timestamptz not null, minutes int not null default 20, team_id uuid references teams on delete set null, topic text);
create table tickets (
  id bigserial primary key, team_id uuid not null references teams on delete cascade, requester_id uuid references people(id),
  topic text not null, skill text not null, location text not null,
  created_at timestamptz not null default now(), claimed_by uuid references staff(user_id), claimed_at timestamptz, resolved_at timestamptz
);
create unique index one_open_ticket_per_team on tickets (team_id) where resolved_at is null;
create table audit_log (id bigserial primary key, at timestamptz not null default now(), kind text not null, text text not null, actor uuid);

-- ---------- Helpers ----------
create or replace function my_role() returns app_role language sql stable security definer set search_path = public as $$
  select coalesce((select role from staff where user_id = auth.uid()), 'participant'::app_role)
$$;
create or replace function is_org() returns boolean language sql stable as $$ select my_role() = 'organizer' $$;
create or replace function my_person() returns uuid language sql stable security definer set search_path = public as $$
  select id from people where user_id = auth.uid()
$$;
create or replace function my_team() returns uuid language sql stable security definer set search_path = public as $$
  select team_id from people where user_id = auth.uid()
$$;
create or replace function teams_locked() returns boolean language sql stable as $$
  select teams_locked_manually or now() >= team_lock_at from settings
$$;

-- ---------- Row level security ----------
alter table settings enable row level security;
alter table staff enable row level security;
alter table people enable row level security;
alter table waves enable row level security;
alter table teams enable row level security;
alter table chat enable row level security;
alter table announcements enable row level security;
alter table questions enable row level security;
alter table question_votes enable row level security;
alter table outbox enable row level security;
alter table submissions enable row level security;
alter table assignments enable row level security;
alter table scores enable row level security;
alter table slots enable row level security;
alter table tickets enable row level security;
alter table audit_log enable row level security;

create policy settings_read on settings for select using (true);
create policy settings_org on settings for update using (is_org());
create policy staff_read on staff for select using (auth.uid() is not null);
create policy staff_self on staff for update using (user_id = auth.uid() or is_org());
create policy people_self on people for select using (user_id = auth.uid() or is_org() or my_role() = 'door');
create policy people_self_update on people for update using (user_id = auth.uid() or is_org());
-- Teammates and team matching read a narrow view instead of the people table.
create view people_public with (security_barrier) as
  select id, first, left(last, 1) as last_initial, pronouns, level, skills, missions, team_id, looking_for_team, bio, first_hackathon
  from people where status = 'confirmed';
grant select on people_public to authenticated;
create policy waves_org on waves for all using (is_org());
create policy teams_read on teams for select using (auth.uid() is not null);
create policy teams_org on teams for all using (is_org());
create policy chat_team on chat for select using (team_id = my_team() or is_org());
create policy chat_post on chat for insert with check (team_id = my_team() and author_id = my_person());
create policy ann_read on announcements for select using (auth.uid() is not null);
create policy ann_org on announcements for all using (is_org());
create policy q_read on questions for select using (auth.uid() is not null);
create policy q_ask on questions for insert with check (author_id = my_person());
create policy q_org on questions for update using (is_org());
create policy qv_read on question_votes for select using (auth.uid() is not null);
create policy qv_mine on question_votes for all using (person_id = my_person()) with check (person_id = my_person());
create policy outbox_self on outbox for select using (person_id = my_person() or is_org());
create policy sub_read on submissions for select using (team_id = my_team() or is_org() or my_role() = 'judge');
create policy sub_write on submissions for insert with check (team_id = my_team() and now() < (select submit_by from settings));
create policy sub_update on submissions for update using (team_id = my_team() and now() < (select submit_by from settings));
create policy asg_read on assignments for select using (judge_id = auth.uid() or is_org());
create policy asg_org on assignments for all using (is_org());
create policy scores_read on scores for select using (judge_id = auth.uid() or is_org());
-- Scores lock on insert: judges get insert only, no update or delete.
create policy scores_insert on scores for insert with check (
  judge_id = auth.uid()
  and exists (select 1 from assignments a where a.judge_id = auth.uid() and a.team_id = scores.team_id)
  and not (select judging_closed from settings)
);
create policy slots_read on slots for select using (auth.uid() is not null);
create policy slots_mentor on slots for all using (mentor_id = auth.uid() or is_org());
create policy tickets_read on tickets for select using (team_id = my_team() or my_role() in ('mentor', 'organizer'));
create policy tickets_open on tickets for insert with check (team_id = my_team() and requester_id = my_person());
create policy tickets_staff on tickets for update using (my_role() in ('mentor', 'organizer') or team_id = my_team());
create policy audit_org on audit_log for select using (is_org());

-- ---------- Rules (security definer, called through supabase.rpc) ----------

-- Invite the next applicants by review score, then first-timers, then application time.
create or replace function send_wave(p_size int) returns int language plpgsql security definer set search_path = public as $$
declare s settings; room int; sent int; w int;
begin
  if not is_org() then raise exception 'organizers only'; end if;
  select * into s from settings;
  room := s.capacity - (select count(*) from people where status in ('confirmed', 'invited'));
  if room <= 0 then return 0; end if;
  insert into waves (size, rsvp_hours) values (least(p_size, room), s.rsvp_hours) returning n into w;
  with pick as (
    select id from people where status in ('applied', 'waitlisted')
    order by score desc, first_hackathon desc, applied_at limit least(p_size, room)
  )
  update people p set status = 'invited', wave = w, invited_at = now(), rsvp_by = now() + make_interval(hours => s.rsvp_hours), waitlist_pos = null
  from pick where p.id = pick.id;
  get diagnostics sent = row_count;
  insert into outbox (person_id, template, channel, body) select id, 'accepted', 'email', '' from people where wave = w;
  insert into outbox (person_id, template, channel, body) select id, 'accepted', 'sms', '' from people where wave = w and sms_consent;
  insert into audit_log (kind, text, actor) values ('wave', format('Wave %s sent to %s people', w, sent), auth.uid());
  return sent;
end $$;

-- Participant answers their invite.
create or replace function rsvp(p_yes boolean) returns person_status language plpgsql security definer set search_path = public as $$
declare me people;
begin
  select * into me from people where user_id = auth.uid() for update;
  if me.status <> 'invited' then raise exception 'No open invite'; end if;
  if now() > me.rsvp_by then raise exception 'Your RSVP window has closed'; end if;
  update people set status = case when p_yes then 'confirmed'::person_status else 'declined' end, responded_at = now() where id = me.id returning status into me.status;
  insert into outbox (person_id, template, channel, body) values (me.id, case when p_yes then 'confirmed' else 'expired' end, 'email', '');
  return me.status;
end $$;

-- Expire late RSVPs and refill released places from the waitlist. Run every 15 minutes (pg_cron).
create or replace function sweep_and_refill() returns int language plpgsql security definer set search_path = public as $$
declare s settings; n_released int; n_refilled int := 0;
begin
  select * into s from settings;
  update people set status = 'expired' where status = 'invited' and rsvp_by < now();
  n_released := least(s.capacity, (select coalesce(sum(size), 0) from waves)) - (select count(*) from people where status in ('confirmed', 'invited'));
  if n_released > 0 then
    with pick as (select id from people where status = 'waitlisted' order by waitlist_pos nulls last, applied_at limit n_released)
    update people p set status = 'invited', refilled = true, invited_at = now(), rsvp_by = now() + make_interval(hours => s.rsvp_hours), waitlist_pos = null
    from pick where p.id = pick.id;
    get diagnostics n_refilled = row_count;
    insert into outbox (person_id, template, channel, body) select id, 'spot-opened', 'email', '' from people p where p.refilled and p.invited_at = now();
  end if;
  with ranked as (select id, row_number() over (order by waitlist_pos nulls last, applied_at) rn from people where status = 'waitlisted')
  update people p set waitlist_pos = ranked.rn from ranked where p.id = ranked.id;
  if n_refilled > 0 then insert into audit_log (kind, text) values ('refill', format('%s places refilled from the waitlist', n_refilled)); end if;
  return n_refilled;
end $$;

create or replace function join_team(p_code text) returns uuid language plpgsql security definer set search_path = public as $$
declare me people; t teams; n int; mx int;
begin
  if teams_locked() then raise exception 'Team lists are locked'; end if;
  select * into me from people where user_id = auth.uid() for update;
  if me.status <> 'confirmed' then raise exception 'Confirm your place first'; end if;
  if me.team_id is not null then raise exception 'Leave your current team first'; end if;
  select * into t from teams where join_code = upper(p_code) for update;
  if t.id is null then raise exception 'No team with that code'; end if;
  select team_max into mx from settings;
  select count(*) into n from people where team_id = t.id;
  if n >= mx then raise exception 'That team is full'; end if;
  update people set team_id = t.id, looking_for_team = false where id = me.id;
  return t.id;
end $$;

-- Door scan. Returns ok, already, not-confirmed or unknown.
create or replace function check_in(p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare p people; c text := upper(regexp_replace(trim(p_code), '^BH27-?', 'BH27-', 'i'));
begin
  if my_role() not in ('door', 'organizer') then raise exception 'door staff only'; end if;
  select * into p from people where code = c for update;
  if p.id is null then return jsonb_build_object('kind', 'unknown', 'code', c); end if;
  if p.status <> 'confirmed' then return jsonb_build_object('kind', 'not-confirmed', 'first', p.first, 'last', p.last, 'status', p.status); end if;
  if p.checked_in_at is not null then return jsonb_build_object('kind', 'already', 'first', p.first, 'last', p.last, 'at', p.checked_in_at); end if;
  update people set checked_in_at = now() where id = p.id;
  return jsonb_build_object('kind', 'ok', 'first', p.first, 'last', p.last, 'age18', p.age18, 'photo_consent', p.photo_consent, 'team_id', p.team_id);
end $$;

-- Weighted score out of 100, same weights as RUBRIC in lib/data.ts.
create or replace function weighted(m jsonb) returns numeric language sql immutable as $$
  select ((m->>'impact')::numeric / 5 * 30) + ((m->>'tech')::numeric / 5 * 25) + ((m->>'design')::numeric / 5 * 15)
       + ((m->>'mission')::numeric / 5 * 15) + ((m->>'pitch')::numeric / 5 * 15)
$$;
create view leaderboard as
  select s.team_id, t.name as team, s.title, round(avg(weighted(sc.marks)), 1) as score, count(sc.*) as judges_scored,
         (select count(*) from assignments a where a.team_id = s.team_id) as judges_assigned
  from submissions s join teams t on t.id = s.team_id left join scores sc on sc.team_id = s.team_id
  group by s.team_id, t.name, s.title order by score desc nulls last;
revoke all on leaderboard from anon, authenticated;

-- After the event: remove personal data, keep counts and projects.
create or replace function delete_personal_data() returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_org() then raise exception 'organizers only'; end if;
  update people set first = 'Deleted', last = 'record', email = id || '@deleted.invalid', phone = '', answer = '', access = '', dietary = '', bio = '', guardian_name = null, user_id = null, sms_consent = false;
  delete from chat; delete from outbox;
  insert into audit_log (kind, text, actor) values ('export', 'Personal data deleted', auth.uid());
end $$;

-- Storage bucket for pitch decks: private, 25 MB, PDF or PowerPoint.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('decks', 'decks', false, 26214400, array['application/pdf', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do nothing;
create policy decks_team_write on storage.objects for insert with check (bucket_id = 'decks' and (storage.foldername(name))[1] = my_team()::text);
create policy decks_read on storage.objects for select using (bucket_id = 'decks' and ((storage.foldername(name))[1] = my_team()::text or my_role() in ('organizer', 'judge')));
