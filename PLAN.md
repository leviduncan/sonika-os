# Sonika OS — Build Plan (PLAN.md)

> Hand this file to Claude Code. It is the single source of truth for building Sonika OS.
> Build in the phase order at the bottom. Read the whole file before writing any code.

---

## 1. What we're building

A **solo-founder operating cockpit** for Darrin, founder of Sonika (a white-label AI voice SaaS for marketing agencies). It is a deployed web app — accessible from Mac, PC, and phone — that keeps the 90-day "first paying agency" sprint in one place: a live scoreboard, a goal cascade, a decisions queue, content-intelligence fuel, the one-page strategy, and a **Company Brain** where Darrin's three AI advisors (Bryce, Michelle, Stacy) push tracked recommendations.

**The single goal it serves:** keep Darrin focused on the work that lands the first paying agency, and make sure his AI team's best advice turns into tracked action instead of dying in chat.

A working visual prototype already exists (`SonikaOS.jsx`) — match its layout, panels, and aesthetic. This plan turns that prototype into a real, data-backed, deployed app.

---

## 2. Architecture (the binding decisions)

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js (App Router) → Vercel** | Cross-device web app; Darrin is a Next.js dev |
| Cross-device | **PWA** (manifest + "add to home screen") | App-like icon on phone, no app store |
| Database | **Supabase (Postgres)** | Managed Postgres + auto API; minimal ops |
| Auth | **Supabase Auth** (single user) | Don't hand-roll auth on a public URL |
| Ingestion + automation | **n8n** (already at `n8n.growclientsai.com`) | Cron + webhooks pull data, write to Supabase |
| AI advisors | **Anthropic Claude API** (server-side only) | The "brains" — persona files as system prompts |

**Data flow:** n8n (cron + webhooks) and Next.js server routes **write** to Supabase. The dashboard **reads** from Supabase. The Anthropic API is called **only** from n8n or Next.js server code — never the browser.

```
            ┌── n8n (cron + webhooks) ──┐
sources ───►│  pull, structure, push    │───► Supabase ◄─── Next.js (Vercel)
Claude API ─┘                           │        ▲                │
                                        └────────┘         reads & renders
                                                            (Mac / PC / phone PWA)
```

### Security (non-negotiable)
- `ANTHROPIC_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` live **only** in server env (Vercel server env + n8n credentials). Never `NEXT_PUBLIC_`, never shipped to the browser.
- All Anthropic calls happen in Next.js **route handlers / server actions** or in n8n — not in client components.
- Inbound n8n webhooks (e.g. "save to OS") require a shared secret header (`N8N_WEBHOOK_SECRET`).
- Single-tenant: this is Darrin's app only. Lock all routes behind auth; enable Supabase Row Level Security.

---

## 3. The AI team — how Bryce, Michelle, Stacy live in the OS

**Core idea:** the personas are just **system prompts**. The three instruction files already exist. To make an advisor "live," call the Claude API with that file as the system prompt + live dashboard context, and store the reply as a recommendation card.

### Persona assets (store in repo)
```
/personas/bryce.md        # Business Strategist instructions
/personas/michelle.md     # Marketing Lead instructions
/personas/stacy.md        # Chief of Staff instructions
/context/sonika-reference-layer.md   # shared facts (pricing, positioning, filters)
/context/who-is-darrin.md            # how to talk to Darrin
```
(Copy the current versions from the Claude Project into these paths.)

### System prompt assembled per call
```
[ persona .md ]
+ [ sonika-reference-layer.md ]
+ [ who-is-darrin.md ]
+ [ live dashboard snapshot: current metrics, this week's goals, open decisions ]
+ instruction: "Return ONE recommendation as JSON. No preamble, no prose outside the JSON."
```

### Required JSON output (so the dashboard can render it cleanly)
```json
{
  "recommendation": "string, <= 280 chars",
  "priority": "high | medium | low",
  "rationale": "1-2 sentences",
  "suggested_action": "one concrete next step Darrin can do this week"
}
```
Parse defensively (strip ```json fences before `JSON.parse`).

### Two integration levels to build now

**Level 1 — Weekly briefing (build fully).**
An n8n cron runs Monday ~6am ET. For each of the three personas it: reads the live snapshot from Supabase → calls Claude API with the assembled system prompt → writes the JSON to `recommendations` with `source = 'weekly_brief'`. The cards appear in the Company Brain panel; Darrin hits **Track** or **Dismiss**.

**Level 2 — "Ask the team" panel + on-demand (build the UI, wire one path).**
An in-app panel with a tab per advisor. Darrin types a question → Next.js server route calls Claude API (same system-prompt assembly, plus the thread history) → reply renders in the thread and is stored in `messages`. Build the panel and wire Bryce end-to-end; Michelle/Stacy reuse the same route. This is the place Darrin works with the team day-to-day, so it's a real feature, not a stub.

**Level 3 — Reactive triggers (OUT OF SCOPE for v1).** Note it in code comments; do not build.

### The "save to OS" bridge (build)
A separate Claude conversation (the Project) can't auto-sync into the OS. So expose an n8n webhook `POST /webhook/save-to-os` that accepts `{ persona, recommendation, priority, rationale, suggested_action, secret }`, validates the secret, and inserts into `recommendations` with `source = 'pushed_from_chat'`. This lets Darrin push a good take from a chat into the dashboard on request.

---

## 4. Data model (Supabase tables)

Single-user; keep it simple. All tables: `id uuid pk default gen_random_uuid()`, `created_at timestamptz default now()`.

**`metrics`** — scoreboard tiles
| col | type | notes |
|---|---|---|
| key | text unique | e.g. `paying_agencies` |
| label | text | "Paying Agencies" |
| value | numeric | current |
| target | numeric | goal |
| unit | text | "" or "$" |
| status | text | `on` / `watch` / `off` |
| hero | bool | highlight tile |
| sort_order | int | |

**`goals`** — command-center cascade
`horizon text (week|month|quarter)`, `text text`, `done bool default false`, `sort_order int`

**`recommendations`** — Company Brain cards
`persona text (bryce|michelle|stacy)`, `body text`, `priority text`, `rationale text`, `suggested_action text`, `status text default 'new' (new|tracked|dismissed)`, `source text (weekly_brief|ask|pushed_from_chat)`

**`decisions`** — IDS queue
`title text`, `note text`, `priority text (off|watch|on)`, `status text default 'open' (open|solved)`, `sort_order int`

**`intel`** — content intelligence
`category text (competitors|x_signals|top_comments|trends)`, `source text`, `body text`, `tag text`

**`messages`** — "Ask the team" threads
`persona text`, `role text (user|assistant)`, `content text`, `thread_id uuid`

Seed every table with the placeholder rows from the prototype so the UI has data on first run.

---

## 5. Dashboard panels (match the prototype)

Bento grid, 12 columns on desktop. Each panel reads from its table; interactions write back.

1. **Top bar** — `SONIKA OS` wordmark + animated waveform; live clock; **T-minus** countdown to the sprint target date (store target in a `settings` row or env).
2. **Launchpad** (full width, slim) — action chips that fire n8n webhooks (draft X post, pull competitor digest, brief from last advisor call, etc.). Each chip → `POST` to its n8n webhook; show a toast on success.
3. **North Star / Mission** — the 90-day goal + big day-counter + % elapsed bar.
4. **Scoreboard** (hero) — 6 metric tiles from `metrics`. Numbers **big and loud**; `paying_agencies` is the highlighted hero tile; on/watch/off status dots; mini-waveform sparkline per tile. This is the loudest thing on the page.
5. **Command Center** — Week/Month/Quarter tabs from `goals`; checkboxes toggle `done` and update the progress bar (writes to Supabase).
6. **Company Brain** — cards from `recommendations` where `status = 'new'`; Track/Dismiss buttons update status. Shows persona badge + priority. (Fed by Level 1 cron + the save-to-OS bridge.)
7. **Decisions (IDS)** — `decisions` where `status = 'open'`; reorder by priority (updates `sort_order`); "Solved" sets status.
8. **Content Intelligence** — tabbed by `intel.category` (Competitors / X Signals / Top Comments / Trends). Top-comments tab is objection-mining fuel for build-in-public.
9. **Ask the Team** (Level 2) — advisor tabs; chat thread per persona backed by `messages`.
10. **Flywheel / Vision** — static one-page strategy (can live in `settings` or hardcoded).

### Mobile (real design decision — don't just stack all panels)
On narrow screens render a condensed **"Today" view**: countdown, top 3 scoreboard numbers, this week's goals, newest 3 Company Brain cards, open decisions. Full bento is desktop/tablet only. Provide a toggle to see the full grid on mobile if wanted.

---

## 6. n8n workflows to build

1. **Weekly advisor briefing** — Cron (Mon 6am ET) → read snapshot from Supabase → 3× Claude API calls (one per persona) → insert into `recommendations` (`source=weekly_brief`).
2. **Content intelligence ingestion** — Cron (daily) → pull sources → Claude API to structure into the JSON shape → upsert into `intel`. (Sources: start with whatever's cheapest — RSS/X lists/competitor pages. Use a scraper only where needed.)
3. **Save to OS** — Webhook `POST /webhook/save-to-os` (secret-protected) → insert into `recommendations` (`source=pushed_from_chat`).
4. **Launchpad actions** — One webhook per chip (draft X post, pull digest, demo follow-up, etc.). Return result to the OS or write to a table the OS reads.

Model guidance: use **Claude Sonnet** (latest) for advisor reasoning, **Claude Haiku** (latest) for cheap ingestion structuring. Confirm current model strings at `docs.claude.com` before wiring (they update). As of now: `claude-sonnet-4-6` and `claude-haiku-4-5-20251001`. Three short weekly calls cost almost nothing — keep it lean.

---

## 7. Design system (match the prototype)

Dark "mission control." Implement as Tailwind theme tokens + CSS variables.

```
bg      #0a0a0c     panel   #141417     panel2  #191a1e
line    #29292f     text    #f4f3f1     sub     #9b9aa4    faint #67666f
amber   #ffb020  (primary accent / signal)
green   #5fd49a  (on track)   red #ff6f52 (off track)   cyan #63b8cb (intel/signal)
```
Fonts: **Bricolage Grotesque** (display/headers + big numbers), **Hanken Grotesk** (body), **JetBrains Mono** (data/labels/countdown). Load via `next/font`.
Motifs: sonic **waveform** (top bar + sparklines), bento panels with subtle hover lift, thin amber progress bars, staggered fade-in on load. Flat, refined, urgent. No purple-on-white, no generic dashboard look.

---

## 8. Environment variables

| Var | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | safe to expose |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | safe to expose |
| `SUPABASE_SERVICE_ROLE_KEY` | **server / n8n only** | full DB access — never client |
| `ANTHROPIC_API_KEY` | **server / n8n only** | never client |
| `N8N_WEBHOOK_SECRET` | server + n8n | auth inbound webhooks |
| `N8N_WEBHOOK_BASE` | server | base URL for launchpad chips |
| `SPRINT_TARGET_DATE` | server | countdown target (or store in `settings`) |

---

## 9. Build phases (do in this order)

- [ ] **Phase 0 — Scaffold.** Next.js (App Router) + Tailwind w/ the design tokens + `next/font` + Supabase client + Supabase Auth (single user, protect all routes) + PWA manifest & icons.
- [ ] **Phase 1 — Data.** Create the tables in §4, enable RLS, seed with the prototype's placeholder rows.
- [ ] **Phase 2 — Read-only dashboard.** Build all panels from §5 reading live from Supabase. Match the prototype's layout and aesthetic.
- [ ] **Phase 3 — Interactivity.** Goal toggles, decision reorder/solve, Track/Dismiss on Company Brain cards — all writing back to Supabase.
- [ ] **Phase 4 — AI team (Level 1) + n8n.** Persona/context files in repo; the JSON system-prompt assembly; the weekly-briefing workflow; content-intel ingestion; the save-to-OS webhook.
- [ ] **Phase 5 — Ask the Team (Level 2) + Launchpad.** In-app advisor chat (Bryce end-to-end, others reuse the route); launchpad chips firing n8n webhooks.
- [ ] **Phase 6 — Mobile + deploy.** Condensed "Today" view; PWA install check on iOS/Android; deploy to Vercel; point n8n at the live Supabase.

---

## 10. Out of scope for v1
Level 3 reactive advisor triggers · team/recruiting/CSM/capacity panels · multi-user/multi-tenant · anything that isn't read-from-DB or a clearly-scoped write. Keep it lean — this is a focus tool, not a second product.

---

## 11. North-star reminder for whoever builds this
The OS exists to push Darrin toward **real agency conversations**, not to become the thing he builds instead of selling. The Company Brain is a quiet weekly nudge, not a content factory. If a feature doesn't help land the first paying agency faster, it waits.
