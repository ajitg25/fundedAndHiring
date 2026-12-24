create schema if not exists funded_hiring;
set local search_path = funded_hiring;

create table startups (
  id text primary key, name text not null, status text, sector text, sub_sector text,
  hq_country text, founded_year int, website text, linkedin text, description text,
  total_raised_usd bigint, last_round_month text, last_round_stage text, last_round_usd bigint,
  round_count int, investors text[] not null default '{}', founders text[] not null default '{}',
  linkedin_key text, domain_key text
);
create index on startups (linkedin_key);
create index on startups (domain_key);

create table rounds (
  id text primary key, startup_id text, company text not null, sector text, month text,
  stage text, amount_usd bigint, lead_investors text[] not null default '{}',
  investors text[] not null default '{}'
);
create index on rounds (month desc);

create table jobs (
  id text primary key, title text not null, role_type text, company text not null, company_type text,
  metro text, city text, workplace text, employment text, experience text,
  posted_at timestamptz, expires_at timestamptz, applicants int, easy_apply boolean,
  salary_min numeric, salary_max numeric, salary_currency text, salary_period text,
  url text not null, company_linkedin text, company_website text, company_employees int,
  linkedin_key text, domain_key text,
  startup_id text, matched_by text check (matched_by in ('linkedin', 'website'))
);
create index on jobs (startup_id);

-- One row per company. Founder emails are never stored.
create table yc_companies (
  slug text primary key, name text not null, batch text, batch_name text, one_liner text,
  industries text[] not null default '{}', team_size int, location text, country text,
  status text, website text, yc_url text, founders text[] not null default '{}'
);

create table directories (
  id text primary key, domain text not null, name text not null, category text, submit_url text,
  domain_rating int, monthly_visits bigint, trend_pct numeric, traffic_month text,
  cost_to_list text, dofollow text, metrics_for text
);

create table buzz_posts (
  id text primary key, title text not null, subreddit text not null, url text not null,
  upvotes int, comments int, posted_at timestamptz, fetched_on date not null
);

-- Reserved before each paid call, so a rerun on the same day can never pay twice.
create table paid_calls (
  day date not null, source text not null, reserved_usd numeric not null,
  charged_usd numeric, created_at timestamptz not null default now(),
  primary key (day, source)
);

create table refreshes (
  dataset text primary key, row_count int not null, refreshed_at timestamptz not null default now()
);

-- Anonymous usage: a random browser id, no personal details.
create table usage_events (
  day date not null, visitor uuid not null,
  action text not null check (action in ('match', 'filter', 'open_job', 'open_link', 'share')),
  hits int not null default 1, first_at timestamptz not null default now(),
  primary key (day, visitor, action)
);
create index on usage_events (visitor);
