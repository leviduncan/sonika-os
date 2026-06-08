-- ===========================================================
-- Sonika OS — Phase 1 schema (PLAN.md §4)
-- Single-tenant. Every table: id uuid pk, created_at timestamptz.
-- RLS enabled; the one authenticated user (Darrin) has full access.
-- n8n uses the service-role key, which bypasses RLS automatically.
-- Safe to re-run (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- ===========================================================

-- ---------- metrics (scoreboard tiles) ----------
create table if not exists public.metrics (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  key        text not null unique,                 -- e.g. paying_agencies
  label      text not null,                        -- "Paying Agencies"
  value      numeric not null default 0,           -- current
  target     numeric not null default 0,           -- goal
  unit       text not null default '',             -- "" or "$"
  status     text not null default 'watch'         -- on | watch | off
             check (status in ('on','watch','off')),
  hero       boolean not null default false,       -- highlight tile
  sort_order integer not null default 0
);

-- ---------- goals (command-center cascade) ----------
create table if not exists public.goals (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  horizon    text not null check (horizon in ('week','month','quarter')),
  "text"     text not null,                        -- the goal text (col name per §4)
  done       boolean not null default false,
  sort_order integer not null default 0
);

-- ---------- recommendations (Company Brain cards) ----------
create table if not exists public.recommendations (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  persona          text not null check (persona in ('bryce','michelle','stacy')),
  body             text not null,
  priority         text check (priority in ('high','medium','low')),
  rationale        text,
  suggested_action text,
  status           text not null default 'new'
                   check (status in ('new','tracked','dismissed')),
  source           text check (source in ('weekly_brief','ask','pushed_from_chat'))
);

-- ---------- decisions (IDS queue) ----------
create table if not exists public.decisions (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title      text not null,
  note       text,
  priority   text not null default 'watch' check (priority in ('off','watch','on')),
  status     text not null default 'open'  check (status in ('open','solved')),
  sort_order integer not null default 0
);

-- ---------- intel (content intelligence) ----------
create table if not exists public.intel (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category   text not null
             check (category in ('competitors','x_signals','top_comments','trends')),
  source     text,
  body       text not null,
  tag        text
);

-- ---------- messages ("Ask the team" threads) ----------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  persona    text not null check (persona in ('bryce','michelle','stacy')),
  role       text not null check (role in ('user','assistant')),
  content    text not null,
  thread_id  uuid not null
);

create index if not exists messages_thread_idx on public.messages (thread_id, created_at);

-- ===========================================================
-- Row Level Security (PLAN.md §1: lock everything behind auth)
-- One permissive policy per table for the authenticated role.
-- anon gets nothing (RLS denies by default).
-- ===========================================================

alter table public.metrics         enable row level security;
alter table public.goals           enable row level security;
alter table public.recommendations enable row level security;
alter table public.decisions       enable row level security;
alter table public.intel           enable row level security;
alter table public.messages        enable row level security;

do $$
declare t text;
begin
  foreach t in array array['metrics','goals','recommendations','decisions','intel','messages']
  loop
    execute format('drop policy if exists %I on public.%I', 'authenticated_full_access', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (true) with check (true)',
      'authenticated_full_access', t
    );
  end loop;
end $$;
