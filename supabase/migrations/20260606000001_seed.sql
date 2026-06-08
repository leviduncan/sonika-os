-- ===========================================================
-- Sonika OS — Phase 1 seed (PLAN.md §4: "Seed every table with the
-- placeholder rows from the prototype"). Data lifted from SonikaOS.jsx.
-- Idempotent: each block only inserts when its table is empty, so
-- re-running won't duplicate rows or clobber live edits.
-- ===========================================================

-- ---------- metrics ----------
insert into public.metrics (key, label, value, target, unit, status, hero, sort_order)
values
  ('paying_agencies', 'Paying Agencies',        0,   1,   '',  'watch', true,  1),
  ('demos_booked',    'Demos Booked',           3,   12,  '',  'watch', false, 2),
  ('trials_live',     'Trials Live',            1,   5,   '',  'off',   false, 3),
  ('mrr',             'MRR',                    0,   497, '$', 'off',   false, 4),
  ('bip_posts',       'Build-in-Public Posts',  18,  30,  '',  'on',    false, 5),
  ('qualified_leads', 'Qualified Leads',        47,  50,  '',  'on',    false, 6)
on conflict (key) do nothing;

-- ---------- goals (week / month / quarter cascade) ----------
insert into public.goals (horizon, "text", done, sort_order)
select * from (values
  ('week',    'Ship onboarding flow v1',              true,  1),
  ('week',    'Record 5 build-in-public posts',       true,  2),
  ('week',    '8 agency outreach DMs',                false, 3),
  ('week',    'Finalize white-label config wizard',   false, 4),
  ('month',   '12 agency demos booked',               false, 1),
  ('month',   'Onboarding flow live end-to-end',      false, 2),
  ('month',   'Trial → paid conversion playbook',     false, 3),
  ('month',   'Demo-day landing page',                true,  4),
  ('quarter', 'First paying agency signed',           false, 1),
  ('quarter', 'Repeatable demo motion',               false, 2),
  ('quarter', '3 case-study-ready clients',           false, 3)
) as v(horizon, "text", done, sort_order)
where not exists (select 1 from public.goals);

-- ---------- recommendations (Company Brain — AI team pushed) ----------
insert into public.recommendations (persona, body, priority, rationale, suggested_action, status, source)
select * from (values
  ('bryce',
   'At $497/mo per agency, model CAC payback before you scale outreach — keep paid acquisition off until demo→close is proven.',
   'high',
   'First-paying-agency economics decide whether outreach scales or stalls.',
   'Build a one-page CAC-payback model before booking the next demo.',
   'new', 'weekly_brief'),
  ('michelle',
   'Built a hook bank: 10 ''agency-owner pain'' angles for this week''s X posts. Lead with the margin story.',
   'medium',
   'Margin is the sharpest pain for agency owners right now.',
   'Draft 3 X posts from the hook bank; lead with the margin angle.',
   'new', 'weekly_brief'),
  ('stacy',
   'Sequenced your week — outreach blocked 9–11a daily, demos batched Thursday. Protected Tue/Wed for build.',
   'medium',
   'Protecting build time keeps the 90-day sprint on track.',
   'Lock 9–11a outreach + Thursday demo batches into the calendar.',
   'new', 'weekly_brief')
) as v(persona, body, priority, rationale, suggested_action, status, source)
where not exists (select 1 from public.recommendations);

-- ---------- decisions (IDS queue) ----------
insert into public.decisions (title, note, priority, status, sort_order)
select * from (values
  ('Pricing: flat $497 vs per-seat',          'Decide before first demo',   'off',   'open', 1),
  ('Email: pick primary for Sonika',          '5 accounts to consolidate',  'watch', 'open', 2),
  ('Demo: lead with live call or dashboard?', 'Affects script + landing',   'watch', 'open', 3)
) as v(title, note, priority, status, sort_order)
where not exists (select 1 from public.decisions);

-- ---------- intel (content intelligence) ----------
insert into public.intel (category, source, body, tag)
select * from (values
  ('competitors',  'Voice-AI platform X',        'Shipped multi-language agent cloning',                         'product'),
  ('competitors',  'Agency-automation tool Y',   'New white-label tier for resellers',                           'pricing'),
  ('competitors',  'Receptionist-AI startup Z',  'Raised seed, pushing outbound calling',                        'funding'),
  ('x_signals',    'Agency owners',              'Complaining about per-minute voice pricing eating margin',     'pain'),
  ('x_signals',    'Build-in-public crowd',      '''White-label or die'' takes trending this week',              'trend'),
  ('x_signals',    'AI-voice niche',             'Demand for HIPAA/compliance-ready agents rising',              'demand'),
  ('top_comments', 'On a competitor demo',       '"But can I rebrand it fully for my clients?"',                 'objection'),
  ('top_comments', 'On a voice-AI thread',       '"How fast can I spin one up per client?"',                     'objection'),
  ('top_comments', 'On an agency post',          '"What''s the markup I can actually keep?"',                    'objection')
) as v(category, source, body, tag)
where not exists (select 1 from public.intel);

-- messages: no prototype placeholder rows; threads are created in Phase 5.
