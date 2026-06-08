import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; redirect?: string }>;
}) {
  const { error, redirect } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="w-full max-w-sm">
        {/* wordmark */}
        <div className="mb-8 text-center">
          <div className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            SONIKA<span className="text-amber"> OS</span>
          </div>
          <div className="mt-2 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.22em] text-faint">
            Founder Cockpit · Sign in
          </div>
        </div>

        <form
          action={signIn}
          className="space-y-4 rounded-2xl border border-line bg-panel p-6"
        >
          <input type="hidden" name="redirect" value={redirect ?? "/"} />

          <label className="block">
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.14em] text-faint">
              Email
            </span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="mt-1.5 w-full rounded-lg border border-line-soft bg-panel2 px-3 py-2.5 text-sm text-text outline-none focus:border-amber"
            />
          </label>

          <label className="block">
            <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.14em] text-faint">
              Password
            </span>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className="mt-1.5 w-full rounded-lg border border-line-soft bg-panel2 px-3 py-2.5 text-sm text-text outline-none focus:border-amber"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-red/30 bg-red-dim px-3 py-2 text-xs text-red">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-amber py-2.5 font-[family-name:var(--font-mono)] text-xs font-bold uppercase tracking-[0.1em] text-bg transition hover:brightness-110"
          >
            Enter cockpit
          </button>
        </form>
      </div>
    </main>
  );
}
