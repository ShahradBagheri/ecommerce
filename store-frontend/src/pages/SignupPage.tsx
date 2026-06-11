import { useEffect, useState, type FormEvent, type ReactElement } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../contexts/AuthContext'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeToggle from '../components/ThemeToggle'

export default function SignupPage(): ReactElement {
  const { t, i18n } = useTranslation()
  const [phoneNumber, setPhoneNumber] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { signup, loading, error, isAuthenticated } = useAuth()
  const isRTL = i18n.language === 'fa'

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    if (!phoneNumber.trim()) {
      setFormError(t('auth.phoneRequired'))
      return
    }

    if (password.length < 6) {
      setFormError(t('auth.passwordTooShort'))
      return
    }

    if (password !== confirmPassword) {
      setFormError(t('auth.passwordsDoNotMatch'))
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
    <section className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_right,_rgba(34,197,94,0.2),_transparent_34%),linear-gradient(145deg,#f0fdf4_0%,#eff6ff_48%,#f8fafc_100%)] px-4 py-10 text-slate-900 dark:bg-[radial-gradient(circle_at_top_right,_rgba(34,197,94,0.18),_transparent_34%),linear-gradient(145deg,#111827_0%,#1f2937_52%,#020617_100%)] dark:text-white">
      <div className="mx-auto w-full max-w-xl rounded-[2rem] border border-white/40 bg-white/85 p-6 shadow-2xl shadow-emerald-300/30 backdrop-blur md:p-8 dark:border-gray-800 dark:bg-gray-900/90 dark:shadow-black/30">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
          >
            <ArrowLeft className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
            {t('common.backHome')}
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>

        <div className="mb-8 space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4" />
            {t('auth.signUp')}
          </span>
          <h2 className="text-3xl font-semibold">{t('auth.createYourAccount')}</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{t('auth.phoneNumber')}</span>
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
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{t('auth.password')}</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                placeholder={t('auth.passwordSignupPlaceholder')}
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{t('auth.confirmPassword')}</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
                placeholder={t('auth.confirmPasswordPlaceholder')}
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{t('auth.emailOptional')}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
              placeholder="you@example.com"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{t('auth.addressOptional')}</span>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={3}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400 dark:focus:ring-emerald-500/20"
              placeholder={t('auth.addressPlaceholder')}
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
            {loading ? t('auth.creatingAccount') : t('auth.createAccount')}
            <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-600 dark:text-slate-300">
          {t('auth.alreadyHaveAccount')}{' '}
          <Link to="/login" className="font-semibold text-emerald-700 transition hover:text-emerald-500 dark:text-emerald-300 dark:hover:text-emerald-200">
            {t('auth.signInHere')}
          </Link>
        </p>
      </div>
    </section>
  )
}
