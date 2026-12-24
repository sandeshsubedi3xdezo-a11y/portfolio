import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { useAuth } from '@/features/auth/AuthProvider'
import { safeNextPath } from '@/features/auth/guards'
import { useSeo } from '@/hooks/useSeo'
import { getErrorMessage } from '@/lib/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BrandMark, FullPageLoader } from '@/components/shared/States'

export default function AdminLoginPage() {
  const { user, isAdmin, initializing, signIn } = useAuth()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useSeo({ title: 'Admin sign in', description: 'Sign in to manage this portfolio.', noindex: true })

  if (!initializing && user && isAdmin) {
    return <Navigate to={next} replace />
  }
  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <FullPageLoader label="Checking your session…" />
      </div>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const cleanEmail = email.trim()
    if (!cleanEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    setSubmitting(true)
    try {
      await signIn(cleanEmail, password)
      navigate(next, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="grid-pattern absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,black,transparent)]" />
        <div className="absolute left-1/2 top-[-16rem] size-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_center,color-mix(in_oklab,var(--primary)_32%,transparent),transparent_66%)] blur-3xl" />
      </div>

      <div className="w-full max-w-4xl overflow-hidden rounded-[2rem] border border-border bg-card/80 shadow-lift backdrop-blur-xl">
        <div className="grid lg:grid-cols-[1.05fr_1fr]">
          <div className="admin-sidebar relative hidden flex-col justify-between overflow-hidden p-8 lg:flex">
            <div aria-hidden="true" className="dot-pattern pointer-events-none absolute inset-0 opacity-[0.07]" />
            <div className="relative">
              <BrandMark
                name="Portfolio Studio"
                textClassName="text-[#f3f0e7] text-xl"
                markClassName="size-10"
              />
              <p className="mt-10 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-[#f0b35c]">
                Private dashboard
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-[#f3f0e7]">
                Shape your portfolio, one section at a time.
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/55">
                Publish projects, upload media, tune branding and read every message — all without touching code.
              </p>
            </div>

            <ul className="relative mt-10 grid gap-3 text-sm text-white/65">
              <li className="flex items-center gap-2.5">
                <Sparkles className="size-4 shrink-0 text-[#f0b35c]" aria-hidden="true" />
                Live preview before anything goes public
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="size-4 shrink-0 text-[#f0b35c]" aria-hidden="true" />
                Row-level security protects every record
              </li>
            </ul>
          </div>

          <div className="p-7 sm:p-9">
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 font-mono text-[0.64rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <Lock className="size-3" aria-hidden="true" />
                Admin access
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-foreground">
                Welcome back
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Sign in with the administrator account created in Supabase Auth.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="admin-email">Email address</Label>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting}
                  aria-invalid={error ? true : undefined}
                />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="admin-password">Password</Label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={submitting}
                    aria-invalid={error ? true : undefined}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/8 px-3.5 py-3 text-sm font-medium leading-snug text-destructive"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              <Button type="submit" size="lg" disabled={submitting} className="mt-1 w-full">
                {submitting ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
                {submitting ? 'Signing in…' : 'Sign in to dashboard'}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/70 pt-5 text-xs text-muted-foreground">
              <Link to="/" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Back to site
              </Link>
              <span>Forgot your password? Reset it in Supabase Auth.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
