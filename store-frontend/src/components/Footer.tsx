import type { ReactElement } from 'react'
import { BadgeCheck, RotateCcw, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStoreSettings } from '../hooks/useStoreSettings'
import { useTheme } from '../hooks/useTheme'
import apiService from '../services/apiService'

export default function Footer(): ReactElement {
  const { t, i18n } = useTranslation()
  const { settings } = useStoreSettings()
  const { theme } = useTheme()

  const isRTL = i18n.language === 'fa'
  const lightModeLogoUrl = settings?.logoUrl
  const darkModeLogoUrl = settings?.darkLogoUrl || settings?.logoUrl
  const logoUrl = theme === 'dark' ? darkModeLogoUrl : lightModeLogoUrl
  const storeName = settings?.storeName || 'Blueberry Store'
  const displayImageUrl = logoUrl ? apiService.getImageUrl(logoUrl) : '/logo.png'
  const currentYear = new Date().getFullYear()

  const footerLinks = [
    { href: '/products', label: t('navbar.products') },
    { href: '/about', label: t('navbar.aboutUs') },
    { href: '/contact', label: t('navbar.contactUs') }
  ]

  const footerBenefits = [
    { icon: Truck, label: t('footer.expressDelivery') },
    { icon: RotateCcw, label: t('footer.refund') },
    { icon: BadgeCheck, label: t('footer.originalProducts') }
  ]

  return (
    <footer className="mt-12 border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-6">
        <div
          className={`overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 ${
            isRTL ? 'text-right' : 'text-left'
          }`}
        >
          <div className="px-6 py-5 sm:px-8 lg:px-10">
            <div className="grid gap-4 text-center sm:grid-cols-3">
              {footerBenefits.map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center justify-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                  <span className="flex h-10 w-10 items-center justify-center text-blue-600 dark:text-blue-400">
                    <Icon size={22} />
                  </span>
                  <span className="font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-gray-800" />

          <div className="grid gap-8 px-6 py-8 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:px-10 lg:py-10">
            <div className={`flex flex-col gap-6 ${isRTL ? 'items-end' : 'items-start'}`}>
              <div className="w-full rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <img
                  src={displayImageUrl}
                  alt={t('footer.logoAlt', { storeName })}
                  className={`h-28 w-full object-contain sm:h-36 ${isRTL ? 'object-right' : 'object-left'}`}
                />
              </div>

              <div className="max-w-2xl space-y-3">
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-blue-600 dark:text-blue-400">
                  {t('footer.brandLabel')}
                </p>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">{storeName}</h2>
                <p className="text-sm leading-7 text-gray-600 dark:text-gray-300 sm:text-base">
                  {t('footer.description')}
                </p>
              </div>
            </div>

            <div className={`flex flex-col justify-between gap-6 ${isRTL ? 'items-end' : 'items-start'}`}>
              <div className="w-full rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                  {t('footer.quickLinks')}
                </p>
                <nav
                  className={`mt-4 flex flex-col gap-3 ${isRTL ? 'items-end' : 'items-start'}`}
                  aria-label={t('footer.quickLinks')}
                >
                  {footerLinks.map((link) => (
                    <Link
                      key={link.href}
                      to={link.href}
                      className="text-base font-medium text-gray-700 transition-colors duration-200 hover:text-blue-600 dark:text-gray-200 dark:hover:text-blue-400"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </div>

              <p className="px-1 text-sm text-gray-600 dark:text-gray-300">{t('footer.tagline')}</p>
            </div>
          </div>

          <div className="border-t border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900 sm:px-8 lg:px-10">
            <div
              className={`flex flex-col gap-2 text-sm text-gray-500 dark:text-gray-400 lg:flex-row ${
                isRTL ? 'lg:flex-row-reverse' : 'lg:justify-between'
              }`}
            >
              <p>{t('footer.copyright', { year: currentYear, storeName })}</p>
              <p>{storeName}</p>
            </div>
            <p className="mt-3 text-[11px] text-gray-400 dark:text-gray-500">
              made with love ❤️
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
