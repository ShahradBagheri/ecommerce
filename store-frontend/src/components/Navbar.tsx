import { useState, useEffect, type ReactElement } from 'react'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import AuthButtons from './AuthButtons'
import ThemeToggle from './ThemeToggle'
import CartIcon from './CartIcon'
import CategoryMenu from './CategoryMenu.tsx'
import { useTheme } from '../hooks/useTheme'
import { useStoreSettings } from '../hooks/useStoreSettings'
import apiService from '../services/apiService'

export default function Navbar(): ReactElement {
  const { i18n, t } = useTranslation()
  const { theme } = useTheme()
  const { settings } = useStoreSettings()
  const [searchQuery, setSearchQuery] = useState('')
  const [hideSecondRow, setHideSecondRow] = useState(false)

  const bannerUrl = theme === 'dark' ? settings?.darkBannerUrl || settings?.bannerUrl : settings?.bannerUrl
  const logoUrl = theme === 'dark' ? settings?.darkLogoUrl || settings?.logoUrl : settings?.logoUrl
  const storeName = settings?.storeName || 'Blueberry Store'
  const isRTL = i18n.language === 'fa'

  const displayImageUrl = bannerUrl ? apiService.getImageUrl(bannerUrl) : logoUrl ? apiService.getImageUrl(logoUrl) : null

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      window.location.href = `/products?q=${encodeURIComponent(searchQuery)}`
    }
  }

  // --- Scroll hide/show logic ---
  useEffect(() => {
    let lastScroll = window.scrollY

    const handleScroll = () => {
      const current = window.scrollY

      if (current > lastScroll && current > 40) {
        // scrolling down
        setHideSecondRow(true)
      } else {
        // scrolling up
        setHideSecondRow(false)
      }

      lastScroll = current
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <nav className="sticky top-0 z-50 bg-gray-50 dark:bg-gray-800 shadow-md border-b border-gray-200 dark:border-gray-700">

      {/* FIRST ROW */}
      <div className="relative flex items-center justify-between gap-4 max-w-7xl mx-auto px-2 pt-5 pb-0 sm:px-5 lg:px-6">
        
        {/* Left: Logo */}
        <a href="/" className="flex items-center flex-shrink-0 group">
          {displayImageUrl ? (
            <img
              src={displayImageUrl}
              alt={storeName}
              className="h-10 max-w-xs object-contain group-hover:scale-105 transition-transform duration-500 ease-out"
            />
          ) : (
            <span className="text-xl font-bold text-gray-900 dark:text-white transition-colors duration-300 group-hover:text-gray-400">
              {storeName}
            </span>
          )}
        </a>

        {/* Middle: Search */}
        <form onSubmit={handleSearch} className="absolute left-1/2 transform -translate-x-1/2 w-full max-w-lg px-4">
          <div className="relative">
            <input
              type="text"
              placeholder={t('search.placeholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full py-2 text-sm rounded-lg bg-gray-200 dark:bg-gray-700 border border-gray-400 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 transition-all duration-300 ${
                isRTL ? 'pl-12 pr-4 text-right' : 'pl-4 pr-12'
              }`}
            />
            <button
              type="submit"
              className={`absolute top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors ${
                isRTL ? 'left-3' : 'right-3'
              }`}
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </form>

        {/* Right: Icons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <CartIcon />
          <div className="w-px h-6 bg-gray-300 dark:bg-gray-700"></div>
          <ThemeToggle />
          <AuthButtons />
        </div>
      </div>
{/* --- SECOND ROW COLLAPSING WRAPPER (fixes dropdown issue) --- */}
<div
  className={`
    transition-all duration-300
    overflow-visible
    ${hideSecondRow ? "py-0 opacity-0 pointer-events-none" : "py-3 opacity-100"}
  `}
>
  <div className="bg-gray-50 dark:bg-gray-800">
    <div className="flex items-center justify-between max-w-7xl mx-auto px-2 sm:px-4 lg:px-6">

      {/* Left */}
      <div className="flex items-center gap-6">
        <CategoryMenu />
        <a href="/" className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
          {t('navbar.home')}
        </a>
        <a href="/products" className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
          {t('navbar.products')}
        </a>
      </div>

      {/* Right */}
      <div className="flex items-center gap-6">
        <a href="/contact" className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
          {t('navbar.contactUs')}
        </a>
        <div className="w-px h-4 bg-gray-300 dark:bg-gray-700"></div>
        <a href="/about" className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
          {t('navbar.aboutUs')}
        </a>
      </div>

    </div>
  </div>
</div>


    </nav>
  )
}
 
