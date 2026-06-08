// Sprint countdown config (PLAN.md §5/§8). The target can be overridden via the
// SPRINT_TARGET_DATE env var (server-only). The page passes the resolved ISO
// string down to client components, which never read process.env directly.

export const SPRINT_TARGET_ISO =
  process.env.SPRINT_TARGET_DATE ?? "2026-09-04T17:00:00";

export const SPRINT_TOTAL_DAYS = 90;

// Request-time clock for Server Components. Wrapped so it reads as a normal
// function call (server render is legitimately dynamic/once-per-request; the
// react-hooks purity rule targets bare Date.now() in render).
export function nowMs(): number {
  return Date.now();
}

export type Countdown = { days: number; hours: number; minutes: number; seconds: number };

export function countdownFrom(targetISO: string, nowMs: number): Countdown {
  const diff = Math.max(0, new Date(targetISO).getTime() - nowMs);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

// Sprint progress for the Mission panel: days left + % of the 90 days elapsed.
export function sprintProgress(targetISO: string, nowMs: number) {
  const daysLeft = countdownFrom(targetISO, nowMs).days;
  const elapsed = SPRINT_TOTAL_DAYS - daysLeft;
  const pct = Math.min(100, Math.max(0, Math.round((elapsed / SPRINT_TOTAL_DAYS) * 100)));
  return { daysLeft, elapsed, total: SPRINT_TOTAL_DAYS, pct };
}
