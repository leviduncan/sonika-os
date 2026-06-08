# Supabase — Sonika OS

Phase 1 data layer (PLAN.md §4). Two migrations:

| File | What it does |
|---|---|
| `migrations/20260606000000_init.sql` | Creates the 6 tables, enables RLS, adds single-user policies |
| `migrations/20260606000001_seed.sql` | Seeds the prototype's placeholder rows (idempotent) |

## Apply it (fastest path — SQL Editor)

1. Supabase dashboard → **SQL Editor** → **New query**
2. Paste the entire contents of `20260606000000_init.sql`, **Run**
3. New query → paste `20260606000001_seed.sql`, **Run**

Both are safe to re-run: schema uses `IF NOT EXISTS`, seeds only insert when the
table is empty, so you won't get duplicates or clobber live edits.

## Apply it (Supabase CLI — optional)

If you adopt the CLI later, this folder is already in the expected layout:

```bash
npx supabase link --project-ref tcowpmebmmqyzvzmfeip
npx supabase db push
```

## Verify

Run this in the SQL Editor — every table should report its seeded row count
(messages is intentionally 0; threads are created in Phase 5):

```sql
select 'metrics' as t, count(*) from public.metrics
union all select 'goals',           count(*) from public.goals
union all select 'recommendations', count(*) from public.recommendations
union all select 'decisions',       count(*) from public.decisions
union all select 'intel',           count(*) from public.intel
union all select 'messages',        count(*) from public.messages
order by t;
```

Expected: metrics 6 · goals 11 · recommendations 3 · decisions 3 · intel 9 · messages 0

Confirm RLS is on (each table should show `rowsecurity = true`):

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

## Notes

- RLS gives the **authenticated** user (Darrin) full access; **anon** gets nothing.
- n8n writes with the **service-role key**, which bypasses RLS — no extra policy needed.
- TS types mirroring this schema live in `src/lib/database.types.ts` and are wired
  into the Supabase clients, so Phase 2 queries are fully typed.
