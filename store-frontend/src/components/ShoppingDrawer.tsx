import { type ReactElement } from 'react'
import { X, ShoppingBag } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCart } from '../contexts/CartContext'
import { useAuth } from '../contexts/AuthContext'

export default function ShoppingDrawer(): ReactElement {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { isAuthenticated } = useAuth()
  const { cart, loading, error, isDrawerOpen, closeDrawer, subtotal } = useCart()
  const isRTL = i18n.language === 'fa'
  const currencySymbol = t('product.currencySymbol')

  const formatCurrency = (value: number): string => {
    const decimals = Number.isInteger(value) ? 0 : 2
    const formatted = value.toLocaleString(i18n.language, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: true
    })
    return isRTL ? `${formatted} ${currencySymbol}` : `${currencySymbol}${formatted}`
  }

  const goToCheckout = (): void => {
    closeDrawer()
    navigate(isAuthenticated ? '/checkout' : '/login')
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-[70] bg-black/40 transition-opacity duration-300 ${isDrawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        className={`fixed left-0 top-0 z-[80] flex h-dvh w-full max-w-sm flex-col bg-white text-gray-900 shadow-2xl transition-transform duration-300 dark:bg-gray-900 dark:text-white ${isDrawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
        aria-hidden={!isDrawerOpen}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-5 w-5" />
            <h2 className="text-lg font-semibold">{t('cart.title')}</h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
            aria-label={t('cart.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
              <div className="h-20 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          ) : !isAuthenticated ? (
            <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              {t('auth.loginRequired')}
            </div>
          ) : !cart || cart.items.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
              {t('cart.empty')}
            </div>
          ) : (
            <div className="space-y-3">
              {cart.items.map((item) => (
                <div key={item.id} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{item.productName}</p>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {item.variantAmount} {item.unitName}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {formatCurrency((item.pricePerUnit ?? 0) * item.quantity)}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                    <span>{t('cart.quantity')}: {item.quantity}</span>
                    <span>{formatCurrency(item.pricePerUnit ?? 0)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 p-5 dark:border-gray-800">
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">{t('cart.subtotal')}</span>
            <span className="text-lg font-semibold text-gray-900 dark:text-white">{formatCurrency(subtotal)}</span>
          </div>
          <button
            type="button"
            onClick={goToCheckout}
            disabled={isAuthenticated && (!cart || cart.items.length === 0)}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 dark:disabled:bg-gray-700"
          >
            {isAuthenticated ? t('cart.checkout') : t('auth.loginSignup')}
          </button>
        </div>
      </aside>
    </>
  )
}
