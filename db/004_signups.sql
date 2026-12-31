set local search_path = funded_hiring;
-- Email alerts. One row for each time someone asks. They only get mail after opening the link we send, which sets confirmed_at.
-- `roles` is the 1 to 5 job roles they chose, as short codes. `list` is the filters they had on.
-- Resend holds the live mailing list and handles unsubscribing.
create table signups (
  token uuid primary key default gen_random_uuid(),
  email text not null check (length(email) between 6 and 254 and email = lower(email)),
  often text not null check (often in ('daily', 'weekly')),
  roles text not null check (roles ~ '^[a-z0-9-]+(,[a-z0-9-]+){0,4}$'),
  list text not null default '' check (length(list) <= 300),
  country text, asked_at timestamptz not null default now(), confirmed_at timestamptz
);
create index on signups (email, asked_at);
create index on signups (asked_at);

-- The website can only call these functions. It can never read the list of emails.
-- Resend sends 100 single emails a day for free, counted in UTC days, so we stop at 90.
create function ask_signup(p_email text, p_often text, p_roles text, p_list text, p_country text, out token uuid, out result text)
language plpgsql security definer set search_path = funded_hiring, pg_temp as $$
declare today timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  perform pg_advisory_xact_lock(hashtext('funded_hiring.signups'));
  if (select count(*) from signups s where s.email = p_email and s.asked_at >= today) >= 3 then result := 'again'; return; end if;
  if (select count(*) from signups s where s.asked_at >= today) >= 90 then result := 'full'; return; end if;
  insert into signups (email, often, roles, list, country) values (p_email, p_often, p_roles, p_list, p_country) returning signups.token into ask_signup.token;
  result := 'ok';
end $$;

-- A link works for 7 days.
create function find_signup(p_token uuid) returns table (email text, often text, roles text, done boolean)
language sql stable security definer set search_path = funded_hiring, pg_temp as $$
  select s.email, s.often, s.roles, s.confirmed_at is not null from signups s
  where s.token = p_token and (s.confirmed_at is not null or s.asked_at > now() - interval '7 days')
$$;
create function confirm_signup(p_token uuid) returns void
language sql security definer set search_path = funded_hiring, pg_temp as $$
  update signups set confirmed_at = now() where token = p_token and confirmed_at is null
$$;

-- The website's user already exists on the live database. A new database gets one that cannot log in yet.
do $$ begin if not exists (select from pg_roles where rolname = 'funded_hiring_counter') then create role funded_hiring_counter nologin; end if; end $$;
grant usage on schema funded_hiring to funded_hiring_counter;
revoke all on signups from public;
revoke all on function ask_signup(text, text, text, text, text), find_signup(uuid), confirm_signup(uuid) from public;
grant execute on function ask_signup(text, text, text, text, text), find_signup(uuid), confirm_signup(uuid) to funded_hiring_counter;
