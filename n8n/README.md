# n8n — Sonika OS (Phase 4)

The AI logic lives in **typed Next.js route handlers** in this repo; n8n is the
thin scheduler/trigger that calls them. All three routes authenticate with the
shared `N8N_WEBHOOK_SECRET` sent as an **`x-webhook-secret` header**.

> Base URL = your deployed app, e.g. `https://sonika-os.vercel.app`.
> For local testing, point n8n at a tunnel (e.g. `ngrok http 3000`) or call the
> routes with `curl` (examples below).

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/api/brief` | POST | `x-webhook-secret` | Weekly advisor briefing → 3 `recommendations` (`weekly_brief`) |
| `/api/ingest-intel` | POST | `x-webhook-secret` | Structure raw sources → `intel` rows |
| `/api/save-to-os` | POST | `x-webhook-secret` | Push a chat take → `recommendations` (`pushed_from_chat`) |

---

## Secrets to set

| Where | Var | Value |
|---|---|---|
| Vercel (server env) + n8n | `N8N_WEBHOOK_SECRET` | a long random string (same on both sides) |
| Vercel (server env) | `ANTHROPIC_API_KEY` | your Anthropic key |
| Vercel (server env) | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role |

Generate a secret: `openssl rand -hex 32` (or `node -e "console.log(crypto.randomBytes(32).toString('hex'))"`).

---

## 1. Weekly advisor briefing (cron)

- **Trigger:** Schedule node, cron `0 6 * * 1` (Mon 06:00), timezone `America/New_York`.
- **Action:** HTTP Request node
  - Method: `POST`
  - URL: `{{BASE}}/api/brief`
  - Header: `x-webhook-secret` = `{{ $env.N8N_WEBHOOK_SECRET }}`
  - Body: none required.
- Returns `{ inserted, total, errors }`. Cards appear in Company Brain (status `new`).

```bash
curl -X POST "$BASE/api/brief" -H "x-webhook-secret: $N8N_WEBHOOK_SECRET"
```

## 2. Content-intelligence ingestion (cron, daily)

- **Trigger:** Schedule node, cron `0 6 * * *` (daily 06:00 ET).
- **Fetch step(s):** pull cheap sources (RSS node, X list, competitor pages via
  HTTP Request). Concatenate the text you want analyzed into one string.
- **Action:** HTTP Request node
  - Method: `POST`
  - URL: `{{BASE}}/api/ingest-intel`
  - Header: `x-webhook-secret` = `{{ $env.N8N_WEBHOOK_SECRET }}`
  - JSON body: `{ "raw": "<concatenated source text>", "replace": true }`
  - `replace: true` clears existing `intel` for a daily full refresh; omit it to append.
- Claude Haiku structures the text into `{category, source, body, tag}` items.

```bash
curl -X POST "$BASE/api/ingest-intel" \
  -H "x-webhook-secret: $N8N_WEBHOOK_SECRET" \
  -H "content-type: application/json" \
  -d '{"raw":"Competitor X shipped multi-language cloning. Agency owners on X complaining about per-minute pricing.","replace":true}'
```

## 3. Save to OS (webhook)

- **Trigger:** Webhook node (or call directly from a Claude chat / shortcut).
- **Action:** HTTP Request node → `{{BASE}}/api/save-to-os`
  - Header: `x-webhook-secret` = `{{ $env.N8N_WEBHOOK_SECRET }}`
  - JSON body:
    ```json
    {
      "persona": "bryce",
      "recommendation": "…the take to track…",
      "priority": "high",
      "rationale": "…optional…",
      "suggested_action": "…optional…"
    }
    ```

```bash
curl -X POST "$BASE/api/save-to-os" \
  -H "x-webhook-secret: $N8N_WEBHOOK_SECRET" \
  -H "content-type: application/json" \
  -d '{"persona":"bryce","recommendation":"Model CAC payback before any paid acquisition.","priority":"high"}'
```

---

## Models (PLAN.md §6)

- Advisors: **Claude Sonnet 4.6** (`claude-sonnet-4-6`).
- Ingestion: **Claude Haiku 4.5** (`claude-haiku-4-5`).

Both use structured outputs, so responses are schema-valid JSON — no fragile
prose parsing. Change the model strings in `src/lib/ai/anthropic.ts` if needed.

> **Level 3 (reactive advisor triggers) is intentionally out of scope for v1**
> (PLAN.md §3). Don't build it yet.
