import { Check, Copy, KeyRound, Server, TriangleAlert } from 'lucide-react'
import { env } from '@/lib/env'

const steps = [
  {
    icon: Copy,
    title: 'Create .env.local',
    body: 'Copy .env.example to .env.local at the project root.',
  },
  {
    icon: KeyRound,
    title: 'Add your Supabase keys',
    body: 'Paste the Project URL and the publishable / anon key from Supabase → Project Settings → API. Never use the service_role key here.',
  },
  {
    icon: Server,
    title: 'Run the SQL migrations',
    body: 'Apply the files in supabase/migrations in order, following SUPABASE_SETUP.md.',
  },
]

export function ConfigMissing() {
  const missing = [
    !env.supabaseUrl ? 'VITE_SUPABASE_URL' : null,
    !env.supabaseAnonKey ? 'VITE_SUPABASE_ANON_KEY' : null,
  ].filter(Boolean)

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-16 text-foreground">
      <div className="w-full max-w-2xl">
        <div className="mb-6 inline-flex items-center gap-2 border border-warning/40 bg-warning/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-warning">
          <TriangleAlert className="size-3.5" aria-hidden="true" />
          Setup required
        </div>

        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
          Connect your portfolio to Supabase.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          The site is ready, but it needs a Supabase project before it can load or manage content. This takes about five
          minutes.
        </p>

        {missing.length > 0 ? (
          <div className="mt-7 border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Missing variables</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {missing.map((name) => (
                <code
                  key={name}
                  className="border border-destructive/25 bg-destructive/10 px-2.5 py-1 font-mono text-xs font-medium text-destructive"
                >
                  {name}
                </code>
              ))}
            </div>
          </div>
        ) : null}

        <ol className="mt-8 grid gap-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex gap-4 border border-border bg-card p-4 sm:p-5"
            >
              <span className="flex size-10 shrink-0 items-center justify-center border border-border bg-background text-primary-ink">
                <step.icon className="size-[1.1rem]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="font-mono text-xs text-muted-foreground">0{index + 1}</span>
                  {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex items-start gap-2.5 border border-border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <Check className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
          <span>
            Restart the dev server after saving <code className="font-mono text-foreground">.env.local</code>. For a
            complete walkthrough — including the first admin user — read{' '}
            <code className="font-mono text-foreground">SUPABASE_SETUP.md</code> in the project root.
          </span>
        </div>
      </div>
    </div>
  )
}
