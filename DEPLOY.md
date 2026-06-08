# Deploy — Sonika OS (Phase 6)

Frontend → **Vercel**, data → **Supabase**, automation → **n8n** (PLAN.md §2).

## 1. Push to a Git remote

```bash
git add -A
git commit -m "Sonika OS v1"
git remote add origin <your-git-url>   # if not already set
git push -u origin main
```

## 2. Import into Vercel

1. [vercel.com](https://vercel.com) → **Add New… → Project** → import the repo.
2. Framework preset: **Next.js** (auto-detected). No build overrides needed.
3. Add the environment variables below, then **Deploy**.

## 3. Environment variables (Vercel → Settings → Environment Variables)

Set these for **Production** (and Preview if you want preview deploys to work).

| Var | Value | Exposure |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://tcowpmebmmqyzvzmfeip.supabase.co` | public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your `sb_publishable_…` key | public |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role JWT | **server only** |
| `ANTHROPIC_API_KEY` | `sk-ant-…` | **server only** |
| `N8N_WEBHOOK_SECRET` | the shared secret (same as n8n) | server only |
| `N8N_WEBHOOK_BASE` | `https://n8n.growclientsai.com/webhook/` | server only |
| `SPRINT_TARGET_DATE` | `2026-09-04T17:00:00` | server only |

> Never prefix the service-role or Anthropic keys with `NEXT_PUBLIC_` — that would ship them to the browser. The `.env.local` in this repo is gitignored; Vercel is the source of truth in production.

## 4. Supabase — allow the production origin

- **Authentication → URL Configuration:** set **Site URL** to your Vercel domain (e.g. `https://sonika-os.vercel.app`) and add it to **Redirect URLs** (covers the `/auth/callback` route if you ever switch to magic links / OAuth).
- The schema + RLS are already applied (`supabase/migrations`). Nothing else to do — the same project serves prod.

## 5. Point n8n at the live app

In your n8n HTTP Request nodes (see `n8n/README.md`), set the base URL to the Vercel domain:

- Weekly brief cron → `POST https://<your-domain>/api/brief` with header `x-webhook-secret`.
- Content-intel cron → `POST https://<your-domain>/api/ingest-intel`.
- Save-to-OS → `POST https://<your-domain>/api/save-to-os`.

The Launchpad webhooks already live in n8n; `N8N_WEBHOOK_BASE` (above) points the app at them.

## 6. PWA install check

After deploying over HTTPS:

- **Android / Chrome:** open the site → browser menu → **Install app** (or the install prompt). Confirm it opens standalone with the amber-waveform icon.
- **iOS / Safari:** Share → **Add to Home Screen**. Confirm the icon + standalone launch (iOS uses the manifest + `apple-touch-icon`; no service worker needed there).
- Verify in Chrome DevTools → **Application → Manifest** (no errors) and **Service Workers** (activated). Offline → navigating shows `offline.html`.

## 7. Post-deploy smoke test

```bash
BASE=https://<your-domain>
curl -X POST "$BASE/api/brief" -H "x-webhook-secret: <secret>"     # → {"inserted":3,...}
```

Then sign in at `$BASE`, confirm the dashboard reads live data, and try **Ask the Team**.

---

### Notes
- `outputFileTracingIncludes` in `next.config.ts` bundles the persona/context `.md` files into the `/api/brief` function so they're readable in production.
- The app is single-tenant: create users in Supabase → Authentication → Users (no public sign-up).
