import { useEffect, useState, type FormEvent, type ReactElement } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, KeyRound, Smartphone } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function LoginPage(): ReactElement {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { login, loading, error, isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    if (!identifier.trim() || !password.trim()) {
      setFormError('Enter your phone number, email, or username and password.')
      return
    }

    try {
      await login(identifier.trim(), password)
      const redirectPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/profile'
      navigate(redirectPath, { replace: true })
    } catch {
      // AuthContext already exposes the error message
    }
  }

  return (
    <section className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.18),_transparent_38%),linear-gradient(135deg,#f8fafc_0%,#e0f2fe_48%,#ecfccb_100%)] px-4 py-10 text-slate-900 dark:bg-[radial-gradient(circle_at_top,_rgba(34,197,94,0.16),_transparent_38%),linear-gradient(135deg,#0f172a_0%,#082f49_52%,#052e16_100%)] dark:text-white">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hidden rounded-[2rem] border border-white/30 bg-white/50 p-10 shadow-2xl shadow-sky-200/50 backdrop-blur xl:block dark:border-white/10 dark:bg-slate-950/35 dark:shadow-black/20">
          <div className="max-w-md space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-white dark:bg-white dark:text-slate-900">
              <Smartphone className="h-4 w-4" />
              Fast Store Access
            </span>
            <h1 className="text-5xl font-semibold leading-tight">
              Sign in with whatever you remember first.
            </h1>
            <p className="text-lg leading-8 text-slate-600 dark:text-slate-300">
              Phone number works best, but email and username work too. The storefront now accepts all three.
            </p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl rounded-[2rem] border border-white/40 bg-white/85 p-6 shadow-2xl shadow-sky-300/30 backdrop-blur md:p-8 dark:border-white/10 dark:bg-slate-950/70 dark:shadow-black/30">
          <div className="mb-8 space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700 dark:bg-sky-500/15 dark:text-sky-200">
              <KeyRound className="h-4 w-4" />
              Sign In
            </span>
            <h2 className="text-3xl font-semibold">Welcome back</h2>
            <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">
              Use your phone number, email, or username with your password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Phone number, email, or username</span>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-500/20"
                placeholder="0912..., you@example.com, or username"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-500/20"
                placeholder="Enter your password"
              />
            </label>

            {(formError || error) && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {formError || error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {loading ? 'Signing in...' : 'Continue to your account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">
            New here?{' '}
            <Link to="/signup" className="font-semibold text-sky-700 transition hover:text-sky-500 dark:text-sky-300 dark:hover:text-sky-200">
              Create your account with your phone number
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
