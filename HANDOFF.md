# Sonika OS — Handoff / State-of-the-Codebase

> Self-contained snapshot for a fresh Claude conversation. Everything needed to
> plan new features (or a rewrite) is inline — you should not need the repo to
> reason about the current design. Written 2026-07-07.

---

## 0. One-paragraph orientation

Sonika OS is a **solo-founder operating cockpit** for Darrin, founder of Sonika
(white-label AI voice SaaS for marketing agencies). It's a deployed web-app
"mission control" dashboard that keeps a 90-day "first paying agency" sprint in
one place: scoreboard, goal cascade, decisions queue, content-intel, and a
**Company Brain** where three AI advisors (Bryce/Michelle/Stacy) push tracked
recommendations. **v1 is feature-complete** — all 6 planned build phases are
implemented and committed. What follows is exactly what exists.

---

## 1. Status at a glance

| Phase (from PLAN.md) | State |
|---|---|
| 0 — Scaffold (Next.js, Tailwind, fonts, Supabase, auth, PWA) | ✅ done |
| 1 — Data (tables, RLS, seed) | ✅ done |
| 2 — Read-only dashboard (all panels) | ✅ done |
| 3 — Interactivity (toggles, reorder, track/dismiss) | ✅ done + inline editing added |
| 4 — AI team Level 1 + n8n | ✅ done |
| 5 — Ask the Team Level 2 + Launchpad | ✅ done (generic across all 3 personas) |
| 6 — Mobile "Today" view + deploy runbook | ✅ built; **not confirmed deployed** |

**Git:** branch `main`, clean tree, 4 commits, **no remote pushed yet**.
```
e6cb7ee Update Workflow
b44179c Add editing feature to all panels
eaadc9f Add importable n8n cron workflows for brief + intel ingest
6331391 Sonika OS v1 — founder cockpit (Phases 0–6)
```

### Open items a plan should address
1. **⚠️ Stale model IDs.** `src/lib/ai/anthropic.ts` uses `claude-sonnet-4-6`
   and `claude-haiku-4-5`. Current models are **Opus 4.8, Sonnet 5, Haiku 4.5,
   Fable 5**. Needs refresh + re-verify the `output_config.effort` / structured-
   output params against current API docs (code comments already flag that
   `effort` behaves differently per model).
2. **Not verified live.** `DEPLOY.md` is a runbook, not a confirmation. No
   evidence of a Vercel deploy or a run against live Supabase data.
3. **Content-intel sources are placeholder.** The Haiku *structuring* step is
   built, but no real source feeds (RSS/X lists/competitor pages) are wired.
4. **Next.js 16 / React 19 / Tailwind 4** — a genuinely newer stack than most
   training data; `AGENTS.md` explicitly warns this Next.js has breaking changes.
   This (plus the model refresh) is the strongest *rewrite* justification; the
   structure itself is sound.

---

## 2. Stack (as built — exact versions)

- **Next.js 16.2.7** (App Router) · **React 19.2.4** · **TypeScript 5**
- **Tailwind v4** (CSS-first `@theme inline`, no JS config) via `@tailwindcss/postcss`
- **Supabase** — `@supabase/supabase-js` 2.107, `@supabase/ssr` 0.10.3
- **Anthropic** — `@anthropic-ai/sdk` 0.102.0 (server-only)
- **n8n** — cron + webhooks (hosted at `n8n.growclientsai.com`)
- **PWA** — manifest route + service worker + offline page + icons
- Fonts via `next/font/google`: **Bricolage Grotesque** (display/numbers),
  **Hanken Grotesk** (body), **JetBrains Mono** (data/labels/countdown)

**Data-flow:** n8n (cron+webhooks) and Next.js server routes *write* to Supabase;
the dashboard *reads* from Supabase; Anthropic is called **only** server-side
(Next.js route handlers or n8n) — never the browser.

---

## 3. Repository map

```
src/app/
  layout.tsx            fonts, metadata, PWA manifest link, Toaster, PwaRegister
  page.tsx              main dashboard (server comp): auth-gate + parallel reads + bento
  globals.css           full design system (tokens + bento/motif CSS)
  manifest.ts           PWA manifest (route handler)
  login/
    page.tsx            login UI
    actions.ts          server action(s) for sign-in
  auth/callback/route.ts    OAuth/magic-link callback
  auth/signout/route.ts     sign-out
  api/
    brief/route.ts       POST — weekly advisor brief (secret; n8n cron)  → recommendations
    ask/route.ts         POST — "Ask the Team" chat (session auth)       → messages
    ingest-intel/route.ts POST — content-intel structuring (secret)      → intel
    save-to-os/route.ts  POST — push a take from a Claude chat (secret)  → recommendations
    launchpad/route.ts   POST — proxy a chip action to its n8n webhook
src/components/
  dashboard/  TopBar Launchpad Mission Scoreboard CommandCenter CompanyBrain
              Decisions ContentIntel Flywheel AskTeam TodayView
              DashboardShell (today/full toggle) editing.tsx primitives.tsx
  ui/toast.tsx  pwa-register.tsx
src/lib/
  ai/anthropic.ts   3 helpers (askAdvisor, generateRecommendation, structureIntel)
  ai/personas.ts    loads persona + context .md, assembles system prompt
  ai/snapshot.ts    builds the live-dashboard text snapshot for prompts
  api-auth.ts       constant-time x-webhook-secret check
  database.types.ts hand-written Supabase types (Row/Insert/Update)
  sprint.ts         SPRINT_TARGET_ISO helper
  supabase/         client.ts server.ts admin.ts middleware.ts
  proxy.ts
personas/  bryce.md michelle.md stacy.md         (real, substantial content)
context/   sonika-reference-layer.md who-is-darrin.md
supabase/migrations/  20260606000000_init.sql (schema+RLS)  ..0001_seed.sql
n8n/import/  weekly-brief, content-intel, + 4 launchpad chip workflows (.json)
public/    icons/*  sw.js  offline.html
PLAN.md  DEPLOY.md  README.md  AGENTS.md/CLAUDE.md  .env.example
```

---

## 4. Data model (Supabase — from `20260606000000_init.sql`)

Single-tenant. Every table: `id uuid pk default gen_random_uuid()`,
`created_at timestamptz default now()`. **RLS enabled on all**; one policy per
table: `for all to authenticated using(true) with check(true)`. `anon` gets
nothing. n8n uses the **service-role key** which bypasses RLS.

| table | key columns (+ CHECK constraints) |
|---|---|
| **metrics** | `key` unique, `label`, `value`, `target`, `unit`, `status ∈ {on,watch,off}`, `hero bool`, `sort_order` |
| **goals** | `horizon ∈ {week,month,quarter}`, `"text"`, `done bool`, `sort_order` |
| **recommendations** | `persona ∈ {bryce,michelle,stacy}`, `body`, `priority ∈ {high,medium,low}`, `rationale`, `suggested_action`, `status ∈ {new,tracked,dismissed}`, `source ∈ {weekly_brief,ask,pushed_from_chat}` |
| **decisions** | `title`, `note`, `priority ∈ {off,watch,on}`, `status ∈ {open,solved}`, `sort_order` |
| **intel** | `category ∈ {competitors,x_signals,top_comments,trends}`, `source`, `body`, `tag` |
| **messages** | `persona`, `role ∈ {user,assistant}`, `content`, `thread_id uuid` — indexed `(thread_id, created_at)` |

Types are hand-mirrored in `src/lib/database.types.ts` (Row/Insert/Update per
table, plus string-literal unions like `Persona`, `Priority`, `IntelCategory`).
Regenerate later with `npx supabase gen types typescript --linked`.

Seed data (`..0001_seed.sql`, idempotent "insert only if table empty"):
- **metrics**: paying_agencies 0/1 (hero), demos_booked 3/12, trials_live 1/5,
  mrr $0/$497, bip_posts 18/30, qualified_leads 47/50.
- **goals**: 4 week / 4 month / 3 quarter (e.g. quarter → "First paying agency signed").
- **recommendations**: one seeded card per advisor (`source=weekly_brief`).
- **decisions**: 3 open (pricing flat vs per-seat; consolidate email; demo angle).
- **intel**: 9 rows across the 4 categories (objection-mining comments included).
- **messages**: none seeded (threads created at runtime).

---

## 5. The AI team (the distinctive part)

**Personas are system prompts.** Per call the system prompt is assembled as:
```
[ personas/<persona>.md ]  +  context/sonika-reference-layer.md  +  context/who-is-darrin.md
```
(`src/lib/ai/personas.ts`, cached in-process; `.md` files bundled into the
serverless function via `outputFileTracingIncludes` in `next.config.ts`).

`src/lib/ai/snapshot.ts` builds a compact **live dashboard snapshot** (current
scoreboard, this week's goals, open decisions) as plain markdown text, appended
to the prompt so advice is grounded in real numbers.

`src/lib/ai/anthropic.ts` — three helpers, all server-only:
| helper | model (⚠️ stale) | output | used by |
|---|---|---|---|
| `generateRecommendation(persona, snapshot)` | `claude-sonnet-4-6` | **structured JSON** (json_schema: recommendation ≤280c, priority, rationale, suggested_action), `effort:"low"` | `/api/brief` |
| `askAdvisor(persona, snapshot, history)` | `claude-sonnet-4-6` | free-form text, `effort:"low"` | `/api/ask` |
| `structureIntel(rawText)` | `claude-haiku-4-5` | structured JSON `{items:[...]}` (no `effort` — errors on Haiku) | `/api/ingest-intel` |

Uses `output_config.format = {type:"json_schema", schema}` for guaranteed shape
(plus a defensive ```json-fence stripper as backup). **These model IDs and the
`output_config`/`effort` param shape are the #1 thing to re-verify against
current API docs.**

**Integration levels (from PLAN):** Level 1 (weekly cron brief) — built. Level 2
(Ask the Team on-demand chat) — built and generic across all 3 personas (better
than the plan's "wire Bryce only"). Level 3 (reactive triggers) — intentionally
out of scope.

---

## 6. API routes (contracts)

All `runtime="nodejs"`. Two auth styles: **machine** routes check
`x-webhook-secret` (constant-time, fail-closed) via `src/lib/api-auth.ts`;
**user** routes check the Supabase session.

| route | auth | body | effect / returns |
|---|---|---|---|
| `POST /api/brief` | secret | none | 3 personas → `generateRecommendation` → insert `recommendations (source=weekly_brief)`. `Promise.allSettled`, partial success OK. → `{inserted,total,errors}` |
| `POST /api/ask` | session | `{persona, message, thread_id?}` | loads thread history + snapshot → `askAdvisor` → persists both turns → `{thread_id, reply}` (returns reply even if persist fails, with `warning`) |
| `POST /api/ingest-intel` | secret | raw source | `structureIntel` → upsert `intel` |
| `POST /api/save-to-os` | secret | `{persona, recommendation, priority?, rationale?, suggested_action?}` | insert `recommendations (source=pushed_from_chat)` → `{ok,id}` (201) |
| `POST /api/launchpad` | session | `{action}` | proxies to `${N8N_WEBHOOK_BASE}/<action>` w/ secret; validates action against an allow-set; returns `{configured:false}` if base unset |

Launchpad allowed actions: `draft-x-post, competitor-digest, brief-last-call,
demo-followup, trial-config, weekly-review`.

---

## 7. Dashboard panels (all built, read live + write back)

Bento grid, 12-col desktop; `DashboardShell` swaps to a condensed **TodayView**
on mobile (countdown, top scoreboard numbers, this week's goals, newest Company
Brain cards, open decisions), with a toggle to the full grid.

1. **TopBar** — SONIKA OS wordmark + animated waveform, live clock, T-minus countdown
2. **Launchpad** — action chips → `POST /api/launchpad` → toast
3. **Mission** — 90-day goal + day-counter + % elapsed
4. **Scoreboard** (hero) — 6 metric tiles, `paying_agencies` highlighted, status dots, sparklines
5. **CommandCenter** — Week/Month/Quarter goal tabs; checkbox toggles `done`
6. **CompanyBrain** — `recommendations status='new'` cards; Track/Dismiss; persona badge + priority
7. **Decisions (IDS)** — open decisions; reorder by priority; Solve
8. **ContentIntel** — tabbed by category; top-comments = objection-mining fuel
9. **AskTeam** — advisor tabs; chat thread per persona backed by `messages`
10. **Flywheel** — static one-page strategy

`page.tsx` auth-gates (`redirect("/login")` if no user), then does one
`Promise.all` of 6 reads and groups goals-by-horizon / intel-by-category /
seeds each advisor tab with its latest thread. Interactivity + inline editing
live in `editing.tsx` / `primitives.tsx`.

---

## 8. Design system (from `globals.css`, Tailwind v4 `@theme inline`)

Dark "mission control." Tokens are CSS vars mapped to Tailwind utilities
(`bg-panel`, `text-sub`, `text-amber`, …):

```
bg #0a0a0c  panel #141417  panel2 #191a1e  line #29292f  line-soft #202024
text #f4f3f1  sub #9b9aa4  faint #67666f
amber #ffb020 (primary/signal)  green #5fd49a (on)  red #ff6f52 (off)  cyan #63b8cb (intel)
+ *-dim rgba variants for tinted backgrounds
```
Motifs: `.bento` 12-col grid + `.span-*`; `.panel` (16px radius, hover border
lift, `rise` fade-in); `.tile` hover-raise; sonic **waveform** (`wave` keyframe),
shimmer progress bars (`shimmer`), `pulse`. Responsive: `@media (max-width:920px)`
collapses every panel to full width, tiles to 2-col. Honors
`prefers-reduced-motion`. Fonts wired as `--font-display/body/mono`.

---

## 9. Security model (non-negotiables, all implemented)

- `SUPABASE_SERVICE_ROLE_KEY` + `ANTHROPIC_API_KEY` are **server-only**, never
  `NEXT_PUBLIC_`, never in a client component.
- All Anthropic calls happen in route handlers / n8n.
- Inbound machine webhooks require `x-webhook-secret` (constant-time compare,
  fails closed if unset).
- Single-tenant: all routes behind Supabase auth; RLS denies `anon`; no public
  sign-up (create users in Supabase dashboard).

---

## 10. Environment variables

| var | scope | notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client+server | project: `tcowpmebmmqyzvzmfeip.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client+server | publishable |
| `SUPABASE_SERVICE_ROLE_KEY` | **server/n8n only** | full DB access |
| `ANTHROPIC_API_KEY` | **server/n8n only** | |
| `N8N_WEBHOOK_SECRET` | server + n8n | inbound webhook auth |
| `N8N_WEBHOOK_BASE` | server | `https://n8n.growclientsai.com/webhook/` |
| `SPRINT_TARGET_DATE` | server | e.g. `2026-09-04T17:00:00` |

`.env.local` exists locally with real values (gitignored); Vercel is prod source
of truth. `.env.example` documents the full set.

---

## 11. n8n workflows (`n8n/import/*.json`, importable)

1. **Weekly Advisor Brief** — Schedule trigger `0 6 * * 1` (tz America/New_York)
   → `POST https://sonika-os.vercel.app/api/brief` w/ `x-webhook-secret`,
   70s timeout. `active:false` until imported/enabled.
2. **Content-intel ingestion** — daily cron → `/api/ingest-intel`.
3. **4 Launchpad chip workflows** — draft-x-post, competitor-digest,
   weekly-review, trial-config.

`DEPLOY.md` covers Vercel import, env vars, Supabase URL config, pointing n8n at
the live domain, PWA install checks (iOS/Android), and a curl smoke test.

---

## 12. Suggested framing for the next Claude conversation

You're handed a **feature-complete v1** that faithfully implements `PLAN.md`.
Good next moves to ask Claude for:
- **Refresh, don't rebuild the core:** update model IDs to the current family
  (Opus 4.8 / Sonnet 5 / Haiku 4.5 / Fable 5), re-verify `output_config`
  structured-output + `effort` params, then confirm a real deploy + live-data run.
- **Then extend:** wire real content-intel sources; consider a `settings` table
  for the sprint target/flywheel copy (currently env/hardcoded); optionally
  revisit Level 3 reactive triggers (currently out of scope).
- **Rewrite only if** you want to re-baseline on the Next.js 16 / React 19 /
  Tailwind 4 conventions deliberately — the data model, security model, and
  panel structure are all worth keeping as-is.

North-star reminder (from PLAN §11): the OS exists to push Darrin toward **real
agency conversations**, not to become the thing he builds instead of selling.
Every feature earns its place by helping land the first paying agency faster.
