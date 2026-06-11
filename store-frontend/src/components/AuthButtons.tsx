import { useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../contexts/AuthContext'
import { ChevronDown } from 'lucide-react'

export default function AuthButtons(): ReactElement {
  const { t } = useTranslation()
  const { isAuthenticated, user, logout } = useAuth()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  return (
    <div className="relative">
      {isAuthenticated && user ? (
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 rounded-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 px-3 py-2 text-sm text-gray-900 dark:text-white transition-all duration-300 ease-out group"
          >
            <span className="group-hover:text-gray-700 dark:group-hover:text-gray-100 transition-colors duration-200">{user.name}</span>
            <ChevronDown className="h-4 w-4 group-hover:scale-110 transition-transform duration-200" />
          </button>
          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 rounded-xl bg-white dark:bg-gray-800 shadow-xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden">
              <Link
                to="/profile"
                className="block px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors duration-300 ease-out"
              >
                {t('auth.profile')}
              </Link>
              <button
                onClick={async () => {
                  await logout()
                  setIsDropdownOpen(false)
                }}
                className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-300 ease-out border-t border-gray-100 dark:border-gray-700"
              >
                {t('auth.logoutButton')}
              </button>
            </div>
          )}
        </div>
      ) : (
        <Link
          to="/login"
          className="rounded-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white px-3 py-2 text-sm font-medium transition-all duration-300 ease-out"
        >
          {t('auth.loginSignup')}
        </Link>
      )}
    </div>
  )
}
