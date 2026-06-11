import { useEffect, useState, type FormEvent, type ReactElement } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Smartphone } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function SignupPage(): ReactElement {
  const [phoneNumber, setPhoneNumber] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { signup, loading, error, isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    if (!phoneNumber.trim()) {
      setFormError('Phone number is required to create your account.')
      return
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    try {
      await signup(phoneNumber.trim(), password, email.trim() || undefined, address.trim() || undefined)
      navigate('/profile', { replace: true })
    } catch {
      // AuthContext already exposes the error message
    }
  }

  return (
    <section className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(34,197,94,0.2),_transparent_34%),linear-gradient(145deg,#f0fdf4_0%,#eff6ff_48%,#f8fafc_100%)] px-4 py-10 text-slate-900 dark:bg-[radial-gradient(circle_at_top_right,_rgba(34,197,94,0.18),_transparent_34%),linear-gradient(145deg,#052e16_0%,#082f49_52%,#020617_100%)] dark:text-white">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hidden rounded-[2rem] border border-white/30 bg-white/55 p-10 shadow-2xl shadow-emerald-200/50 backdrop-blur xl:block dark:border-white/10 dark:bg-slate-950/35 dark:shadow-black/20">
          <div className="max-w-lg space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-white">
              <Smartphone className="h-4 w-4" />
              Phone-First Signup
            </span>
            <h1 className="text-5xl font-semibold leading-tight">
              Create your store account with your number at the center.
            </h1>
            <p className="text-lg leading-8 text-slate-600 dark:text-slate-300">
              Start with your phone number, set a password, and add email or address only if you want to.
            </p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl rounded-[2rem] border border-white/40 bg-white/85 p-6 shadow-2xl shadow-emerald-300/30 backdrop-blur md:p-8 dark:border-white/10 dark:bg-slate-950/70 dark:shadow-black/30">
          <div className="mb-8 space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4" />
              Sign Up
            </span>
            <h2 className="text-3xl font-semibold">Create your account</h2>
            <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">
              Your phone number is the main identifier for store access.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Phone number</span>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                placeholder="0912..."
              />
            </label>

            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                  placeholder="At least 6 characters"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Confirm password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                  placeholder="Repeat your password"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Email (optional)</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                placeholder="you@example.com"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Address (optional)</span>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={3}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                placeholder="Delivery details if you want to save them now"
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
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Creating account...' : 'Create account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-emerald-700 transition hover:text-emerald-500 dark:text-emerald-300 dark:hover:text-emerald-200">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
