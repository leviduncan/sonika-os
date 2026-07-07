-- ===========================================================
-- Sonika OS v2 — Phase 0: settings key/value store (PLAN-v2 §3)
-- Holds config that shouldn't be hardcoded: the sprint target date and the
-- Flywheel one-page-strategy copy. Env vars / hardcoded defaults remain the
-- fallback (the app reads settings first, then falls back).
-- Additive + idempotent (matches v1 migration style). Safe to re-run.
-- ===========================================================

create table if not exists public.settings (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  key        text not null unique,
  value      text not null default ''
);

-- RLS: same authenticated-only policy as every v1 table.
alter table public.settings enable row level security;
drop policy if exists authenticated_full_access on public.settings;
create policy authenticated_full_access on public.settings
  for all to authenticated using (true) with check (true);

-- Seed only if the table is empty (idempotent; won't clobber live edits).
insert into public.settings (key, value)
select * from (values
  ('sprint_target_date',     '2026-09-04T17:00:00'),
  ('flywheel_steps',         '["Build a great white-label product","Agencies win with their clients","Agencies show the results","More agencies join"]'),
  ('flywheel_vision_lead',   'The operating layer for'),
  ('flywheel_vision_accent', 'every agency''s AI voice offering.')
) as v(key, value)
where not exists (select 1 from public.settings);
