create table if not exists profiles (
  owner_sub text primary key,
  display_name text not null default '',
  whatsapp_e164 text,
  checkin_hour integer not null default 21,
  checkin_minute integer not null default 0,
  timezone text not null default 'Africa/Douala',
  referral_code text not null unique,
  pending_mentor_name text,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id text primary key,
  owner_sub text not null,
  name text not null,
  color text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists categories_owner_idx on categories (owner_sub, sort_order);

create table if not exists visions (
  category_id text primary key references categories (id),
  owner_sub text not null,
  sentence text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists goals (
  id text primary key,
  owner_sub text not null,
  category_id text not null references categories (id),
  title text not null,
  kind text not null,
  year integer,
  start_date date,
  end_date date,
  notes text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists goals_owner_idx on goals (owner_sub, category_id);

create table if not exists day_items (
  id text primary key,
  owner_sub text not null,
  day date not null,
  category_id text,
  goal_id text,
  title text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists day_items_owner_day_idx on day_items (owner_sub, day);

create table if not exists daily_reviews (
  owner_sub text not null,
  day date not null,
  note text not null default '',
  mood text,
  submitted_at timestamptz,
  submitted_by text,
  source text,
  primary key (owner_sub, day)
);

create table if not exists period_reviews (
  id text primary key,
  owner_sub text not null,
  kind text not null,
  period_start date not null,
  note text not null default '',
  submitted_at timestamptz,
  unique (owner_sub, kind, period_start)
);

create table if not exists mentorships (
  id text primary key,
  mentor_sub text not null,
  mentee_sub text not null,
  created_at timestamptz not null default now(),
  unique (mentor_sub, mentee_sub)
);

create index if not exists mentorships_mentor_idx on mentorships (mentor_sub);
create index if not exists mentorships_mentee_idx on mentorships (mentee_sub);

create table if not exists whatsapp_messages (
  id text primary key,
  owner_sub text not null,
  direction text not null,
  day date,
  body text not null,
  wa_message_id text,
  status text not null,
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_messages_owner_idx on whatsapp_messages (owner_sub, created_at);

create table if not exists app_kv (
  name text primary key,
  value text not null
);
