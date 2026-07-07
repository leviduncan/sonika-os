# Sonika OS v2 — Build Plan (PLAN-v2.md)

> Hand this file to Claude Code. It is the single source of truth for Sonika OS v2.
> Read HANDOFF.md first (state of the v1 codebase), then this whole file, before writing any code.
> Build in the phase order at the bottom. **v1 is already deployed and confirmed live in production**
> (HANDOFF.md predates this — ignore its "not confirmed deployed" open item). Phase 0 is a short
> foundations refresh, and every later phase must be verified against the live production app.

---

## 1. What v2 is

v1 is a feature-complete solo-founder cockpit (scoreboard, goals, decisions, Company Brain, content intel, Ask the Team). v2 turns it into a **pocket company**: the cockpit stops just *reporting* on the business and starts *running* three of its departments.

v2 adds, in priority order:

1. **Pipeline** (sales department) — real leads and deals with next steps, not just aggregate metrics. Bryce drafts follow-ups. Deals stop being forgotten.
2. **Content Engine** (marketing department) — one raw input in, a batch of platform-ready drafts out, in Darrin's voice. Michelle is the brain. The Tue/Thu LinkedIn cadence never starts from a blank page.
3. **Knowledge Base** (customer-success department, minimal) — an objection/FAQ library that feeds demo prep. Deliberately small; there are no customers yet.
4. **Chief of Staff upgrade** (operations department) — Stacy graduates from reactive chat to: a daily morning brief, a quick-capture inbox that files anything to the right table, and cross-module awareness. This is v1's deferred "Level 3," scoped tightly.

**Explicitly deferred to v3:** Money Cockpit (finance module — receipts, AR/AP, tax set-aside). Do not build any of it. Leave a code comment where it would slot in (a 7th nav position / bento slot), nothing more.

**The single goal is unchanged:** land the first paying agency. Pipeline is first in the build order because it serves that goal most directly.

---

## 2. Ground rules (binding)

- **Refresh, don't rebuild.** The v1 data model, security model, panel structure, and design system are sound (HANDOFF §12). Extend them. Match existing patterns in the repo before introducing new ones — same file layout (`src/lib/ai/*`, route handlers under `src/app/api/*`, components under `src/components/dashboard/`), same auth styles, same RLS pattern, same seed-if-empty migration style.
- **Security model carries over unchanged** (HANDOFF §9): Anthropic + service-role keys server-only; machine routes check `x-webhook-secret` constant-time; user routes check the Supabase session; single-tenant; RLS on every new table with the same authenticated-only policy.
- **All Anthropic calls stay server-side** (route handlers or n8n). Never the browser.
- **Structured outputs for anything the UI renders.** Same pattern as v1's `generateRecommendation`: JSON schema via `output_config`, defensive fence-stripping as backup.
- **North-star filter:** if a feature doesn't help land the first paying agency faster, it waits. When in doubt during implementation, cut scope, don't add it.

---

## 3. Phase 0 — Refresh foundations (short)

v1 is **live in production and working** (phone PWA included). Do not touch the deploy setup except to verify. Before any v2 feature work:

1. **Refresh model IDs.** `src/lib/ai/anthropic.ts` uses stale strings. **Verify current model strings and the `output_config` / `effort` parameter shapes at `docs.claude.com` before wiring — do not trust that file or HANDOFF.md for model names.** (HANDOFF claims a "Sonnet 5" exists; as of this plan's writing the current API family is `claude-fable-5`, `claude-opus-4-8`, `claude-sonnet-4-6`, `claude-haiku-4-5-20251001` — the docs win if they disagree.) Guidance: latest **Sonnet** for advisor reasoning and content drafting, latest **Haiku** for cheap structuring/classification. Smoke-test `/api/brief` and `/api/ask` against production after the swap.
2. **Confirm the n8n crons are enabled** against the production domain (weekly brief + intel ingest). If the weekly brief hasn't been producing Monday cards, fix that here.
3. **Add a `settings` table** (`key text unique`, `value text`) and move `SPRINT_TARGET_DATE` + the Flywheel copy into it. Keep the env var as fallback. Run the migration against live Supabase — from here on, every migration in this plan targets the production database.

Exit criteria: Monday cron produces three real Company Brain cards on current model IDs; `settings` live.

**Deployment rule for all later phases:** v2 ships incrementally to the working production app. Migrations must be additive and idempotent (same seed-if-empty style as v1); never break the live dashboard mid-phase. Deploy and verify on the phone at the end of each phase, not just at the end.

---

## 4. Module A — Pipeline (sales)

### Why
Most deals aren't lost, they're forgotten. Every prospect agency lives in one place with a status, a value, a next step with a due date, and a last-contact date. The scoreboard's demo/trial/paying numbers stop being hand-edited and start being *derived from reality*.

### Data model
**`deals`**
| col | type | notes |
|---|---|---|
| name | text | agency name |
| contact_name | text | |
| contact_channel | text | e.g. "LinkedIn DM", "email", "Upwork" |
| stage | text | `lead \| contacted \| demo_booked \| demo_done \| trial \| proposal \| won \| lost` (CHECK) |
| value | numeric | expected MRR |
| next_step | text | |
| next_step_due | date | nullable |
| last_contact | date | nullable |
| notes | text | |
| sort_order | int | |

**`deal_events`** — lightweight activity log
| col | type | notes |
|---|---|---|
| deal_id | uuid fk → deals | on delete cascade |
| kind | text | `note \| email \| call \| stage_change \| ai_draft` (CHECK) |
| body | text | |

Standard `id` / `created_at` on both. RLS same as all v1 tables. Seed 3–4 plausible deals across stages plus a couple of events so the panel isn't empty.

### Panel: **Pipeline** (new bento panel, wide — visually second only to Scoreboard)
- Kanban-lite: columns (or a compact grouped list on smaller widths) by stage; card shows name, value, next step + due, last contact.
- Stage changes via a select or drag (a select is fine — don't add a drag library for this); every stage change writes a `deal_events` row (`kind='stage_change'`).
- Inline editing using the existing `editing.tsx` primitives.
- **Stale highlighting:** amber card border when `next_step_due` is past OR `last_contact` > 7 days ago; red when > 14. Compute client-side from the dates — no extra columns.
- Clicking a card opens a detail view (drawer or expanded card) with the event log, notes, and a **"Draft follow-up"** button.

### Metric sync (scoreboard goes live)
After any deal write, recompute and update `metrics` from `deals`:
- `demos_booked` = count stage ∈ {demo_booked, demo_done, trial, proposal, won}
- `trials_live` = count stage = trial
- `paying_agencies` = count stage = won
- `qualified_leads` = count stage ∉ {lost}

Implement as a server-side helper called by the deal write paths (server action or route). Do **not** hand this to a DB trigger — keep the logic in app code where it's debuggable. `mrr` and `bip_posts` stay manual for now.

### AI: Bryce drafts the follow-up
**`POST /api/deal-followup`** (session auth) — body `{deal_id}`:
1. Load the deal + its last ~10 events + the live snapshot.
2. Call Bryce (same persona assembly as v1) with a follow-up-drafting instruction; structured JSON out: `{ message: string, channel_hint: string, reasoning: string }`. Message in Darrin's direct, no-hype voice; short; one clear ask.
3. Save as a `deal_events` row (`kind='ai_draft'`), return to the UI with a copy-to-clipboard button. **Never auto-send anything.** Darrin sends it himself from the real channel.

---

## 5. Module B — Content Engine (marketing)

### Why
The best ideas show up on a walk, not at the desk. One raw input (a typed or dictated half-formed idea) goes in; a reviewed queue of platform-ready drafts comes out, sounding like Darrin, not like a generic AI.

### Data model
**`content_items`**
| col | type | notes |
|---|---|---|
| source_input | text | the raw idea this batch came from |
| platform | text | `linkedin \| x \| newsletter` (CHECK) |
| body | text | the draft |
| hashtags | text | nullable — **required for linkedin** |
| image_prompt | text | nullable — **required for linkedin** |
| status | text | `draft \| approved \| posted \| discarded` (CHECK, default `draft`) |
| scheduled_for | date | nullable |

Seed 2–3 items so the queue renders.

### Voice context
Add **`context/voice-linkedin.md`** to the repo — Darrin will supply the content (it exists as a Claude skill; leave a placeholder file with a TODO header if not provided at build time). Load it into the system prompt **only** for content-generation calls, alongside Michelle's persona + the shared context files. Michelle's rules apply: clean brand voice, no profanity, buyer = marketing agency owners.

### Generation route
**`POST /api/content-generate`** (session auth) — body `{input, platforms?}` (default all three):
1. Assemble Michelle + voice file + shared context + snapshot.
2. One Sonnet call, structured JSON: `{ items: [{ platform, body, hashtags?, image_prompt? }] }`. Default batch: **1 LinkedIn post, 2 X posts, 1 newsletter section.**
3. **Hard rule: every LinkedIn item must include `hashtags` and `image_prompt`.** Enforce in the JSON schema and validate before insert; regenerate-or-reject if missing. (This is a standing rule of Darrin's — it is not optional.)
4. Insert all items as `status='draft'`, return them.

**Voice input:** do **not** build audio upload/transcription in v2. The capture box is a textarea; phone dictation into it covers the voice-memo use case. Note this in a code comment.

### Panel: **Content Engine** (new bento panel)
- Capture box (textarea + "Generate" button) at top → calls the route, toast on success.
- Queue below, tabbed or filtered by platform: draft cards with body, hashtags, image prompt; actions **Approve / Discard / Copy**; inline edit via existing primitives. Approving sets `status='approved'`; a "Mark posted" action sets `posted`.
- When a LinkedIn item is marked `posted`, increment the `bip_posts` metric (same server-side recompute pattern as Pipeline).
- Retire the old `draft-x-post` Launchpad chip in favor of this panel (remove from the allow-set or repoint it here).

---

## 6. Module C — Knowledge Base (customer success, minimal)

Deliberately the smallest module. It exists to make demos sharper, not to answer customers — there are none yet.

**`kb_entries`**
| col | type | notes |
|---|---|---|
| kind | text | `objection \| faq \| positioning` (CHECK) |
| trigger | text | the question/objection as a prospect says it |
| answer | text | Darrin's best response |
| source | text | where it came from (call, comment, DM) |

Seed by migrating the objection-style rows currently living in `intel` (`top_comments`) into proper entries — keep the intel rows, just seed kb from their substance.

**Panel:** compact searchable list (client-side filter is fine), grouped by kind, inline add/edit. Small bento slot.

**Demo prep (the payoff):** **`POST /api/demo-prep`** (session auth) — body `{deal_id}`: loads the deal + events + **all** kb_entries (it's small) + snapshot → Bryce returns structured `{ talking_points: string[], likely_objections: [{objection, response}], one_thing_to_ask: string }` → rendered in the deal detail view and saved as a `deal_events` row (`kind='ai_draft'`). Add a **"Prep demo"** button next to "Draft follow-up" on deals in `demo_booked` stage.

Out of scope here: chat widget, email auto-responses, customer-facing anything. Comment the door shut.

---

## 7. Module D — Chief of Staff upgrade (Stacy, operations)

Three tightly-scoped capabilities. This is "Level 3 lite" — no autonomous actions, no sending anything.

### 7.1 Snapshot v2 (do this first — everything else feeds on it)
Extend `src/lib/ai/snapshot.ts` to include: pipeline summary (count per stage, list of stale deals with names + days stale, next steps due in 3 days), content queue counts (drafts awaiting review, days since last posted LinkedIn item), open decisions, this week's goals, scoreboard. Keep it compact markdown as in v1. All three advisors get grounded in the whole business automatically.

### 7.2 Daily morning brief
**`briefs`** table: `body text`, `date date unique`.

**`POST /api/daily-brief`** (secret auth, for n8n): build snapshot v2 → Stacy persona with a brief-writing instruction → structured `{ body }` (markdown, ≤ ~150 words: state of the sprint, the stale/urgent items, and **exactly one** "most important thing today" — one next action, never a list of five) → upsert into `briefs` for today.

**n8n:** daily cron Mon–Fri 6:30am ET → `POST /api/daily-brief`. Ship as an importable workflow JSON in `n8n/import/` like the v1 workflows, `active:false`.

**UI:** the brief renders at the **top of the mobile TodayView** and as a slim strip under the TopBar on desktop. This is the "state of your business before coffee" feature — it must be the first thing visible on the phone.

### 7.3 Quick capture (the ADHD-critical feature)
One input, always reachable (TopBar on desktop, top of TodayView on mobile): Darrin types or dictates *anything* — "verano agency said maybe next month", "idea: post about the demo that went sideways", "decide: flat vs per-seat pricing".

**`POST /api/capture`** (session auth) — body `{text}`:
1. Haiku call with snapshot context, structured JSON: `{ destination: "deal_event" | "new_deal" | "goal" | "decision" | "content_idea" | "kb_entry", payload: {...}, confidence: number }`. For `deal_event`, Haiku must pick the matching existing deal from the snapshot (by name) or fall back to `new_deal`.
2. If `confidence ≥ 0.7`: insert into the target table, toast "Filed → Pipeline: Verano" (undoable: the toast offers Undo for ~5s which deletes the row).
3. If `< 0.7`: return the classification and show a one-tap chooser of the destinations instead of guessing.

Nothing is ever silently dropped — on any model/parse failure, insert the raw text as an open `decisions` row titled "Unfiled capture" so it surfaces.

### 7.4 Ask-the-Team upgrade (small)
`/api/ask` already exists — just swap in snapshot v2 so Stacy (and the others) can answer "what did I commit to this week" and "which deals are going cold" from real data. No tool-use loop, no write access from chat in v2.

---

## 8. Dashboard changes (v2 layout)

Bento grid stays. New/changed panels, roughly in visual priority:

1. **TopBar** — add the quick-capture input + today's-brief strip (desktop).
2. **Scoreboard** — unchanged visually; now fed by pipeline-derived metrics.
3. **Pipeline** — new, wide panel (see §4).
4. **Content Engine** — new panel (see §5).
5. **CommandCenter / CompanyBrain / Decisions** — unchanged.
6. **Knowledge Base** — new small panel (see §6).
7. **ContentIntel** — keep, but wire at least one **real source** into the daily ingest (start with the cheapest: 1–2 competitor RSS/blog feeds or public pages fetched in n8n → existing `/api/ingest-intel`). Placeholder feeds were a v1 open item; close it.
8. **AskTeam / Flywheel** — unchanged (Ask gets snapshot v2 under the hood).

**Mobile TodayView (update):** order = daily brief → countdown → top 3 scoreboard → **stale deals + next steps due** → quick capture → this week's goals → newest Brain cards. The phone view is now operational, not just a status readout.

Design system, fonts, tokens, motifs: **unchanged**. New panels must look native to the existing `globals.css` system — reuse `.panel`, `.tile`, status-dot, and shimmer-bar patterns; amber remains the signal color; stale-deal states use the existing amber/red tokens.

---

## 9. New API routes (contracts summary)

| route | auth | body | effect |
|---|---|---|---|
| `POST /api/deal-followup` | session | `{deal_id}` | Bryce drafts follow-up → `deal_events(ai_draft)` → returns draft |
| `POST /api/demo-prep` | session | `{deal_id}` | Bryce prep sheet from deal + kb → `deal_events(ai_draft)` → returns |
| `POST /api/content-generate` | session | `{input, platforms?}` | Michelle batch → `content_items(draft)` → returns items |
| `POST /api/daily-brief` | secret | none | Stacy brief → upsert `briefs` |
| `POST /api/capture` | session | `{text}` | Haiku classify → insert to destination table (or chooser / unfiled fallback) |

All `runtime="nodejs"`, same auth helpers as v1.

---

## 10. n8n workflows (additions)

1. **Daily brief** — cron Mon–Fri 6:30am ET → `/api/daily-brief` (secret). Importable JSON.
2. **Content-intel: real sources** — extend the existing daily ingest to fetch 1–2 real feeds before the structuring step.
3. Existing weekly-brief cron: unchanged, but it now benefits from snapshot v2 automatically.

---

## 11. Environment variables (additions)

None required beyond v1's set. `SPRINT_TARGET_DATE` moves to the `settings` table (env kept as fallback).

---

## 12. Build phases (do in this order)

- [ ] **Phase 0 — Refresh foundations.** §3 in full: model IDs current + smoke-tested in prod, crons confirmed, `settings` table live. Commit + push before proceeding.
- [ ] **Phase 1 — Pipeline data + panel.** `deals` + `deal_events` migrations, seed, panel with stage changes, stale highlighting, inline edit, metric sync.
- [ ] **Phase 2 — Pipeline AI.** `/api/deal-followup`, deal detail view with event log + draft button.
- [ ] **Phase 3 — Content Engine.** `content_items` migration + seed, voice context file, `/api/content-generate` with the LinkedIn hashtags/image-prompt hard rule, panel with capture + review queue, `bip_posts` sync.
- [ ] **Phase 4 — Knowledge Base + demo prep.** `kb_entries` migration + seed-from-intel, panel, `/api/demo-prep`, Prep-demo button on deals.
- [ ] **Phase 5 — Chief of Staff.** Snapshot v2 (first), `briefs` + `/api/daily-brief` + n8n cron JSON, quick capture end-to-end with undo + unfiled fallback, TodayView reorder.
- [ ] **Phase 6 — Close the loop.** Real intel source(s) wired, TodayView polish, PWA re-check on phone, then run one full real day in production: morning brief → capture → follow-up draft → content batch.

Each phase ends with a commit, a production deploy, and a phone check. Test writes against live Supabase before moving on.

---

## 13. Out of scope for v2

Money Cockpit (all of it — v3) · customer-facing support bot / chat widget · audio transcription · auto-sending any message anywhere · autonomous advisor actions (full Level 3) · drag-and-drop libraries · multi-user/multi-tenant · analytics dashboards. Keep it lean.

---

## 14. North-star reminder

The OS exists to push Darrin toward **real agency conversations**. v2's success test is behavioral, not technical: does the morning brief name one next action, does the pipeline surface the deal going cold, does a walk-idea become a posted LinkedIn draft without a blank page. If a feature doesn't shorten the path to the first paying agency, it waits.
