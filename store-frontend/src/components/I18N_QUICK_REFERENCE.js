// Quick Reference: Using i18n in Your Components

import { useTranslation } from 'react-i18next'

// ============================================
// BASIC USAGE
// ============================================

export default function Example() {
  const { t, i18n } = useTranslation()

  // Get translated string
  console.log(t('navbar.home'))  // "Home" (or translated equivalent)

  // Get current language code
  console.log(i18n.language)  // "en" or "es" or "fr"

  // Change language
  const handleLanguageChange = (lang) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('language', lang)
  }

  return (
    <div>
      <h1>{t('product.title')}</h1>
      <button onClick={() => handleLanguageChange('es')}>
        Switch to Spanish
      </button>
    </div>
  )
}

// ============================================
// ACCESSING NESTED TRANSLATIONS
// ============================================

// If translation file has:
// {
//   "navbar": {
//     "home": "Home",
//     "products": "Products"
//   }
// }

const home = t('navbar.home')      // "Home"
const products = t('navbar.products')  // "Products"

// ============================================
// WITH INTERPOLATION (Variables)
// ============================================

// Translation file:
// {
//   "greeting": "Hello {{name}}, welcome to {{app}}"
// }

const message = t('greeting', { 
  name: 'John', 
  app: 'Blueberry' 
})
// Result: "Hello John, welcome to Blueberry"

// ============================================
// CONDITIONAL RENDERING
// ============================================

export function ConditionalExample() {
  const { t, i18n } = useTranslation()

  return (
    <div>
      {i18n.language === 'es' && <p>{t('navbar.home')}</p>}
      {i18n.language === 'fr' && <p>{t('navbar.home')}</p>}
    </div>
  )
}

// ============================================
// IN JSX ATTRIBUTES
// ============================================

export function FormExample() {
  const { t } = useTranslation()

  return (
    <input 
      placeholder={t('search.placeholder')}
      aria-label={t('search.search')}
    />
  )
}

// ============================================
// COMMON KEYS IN PROJECT
// ============================================

// Navbar
t('navbar.home')
t('navbar.products')
t('navbar.about')
t('navbar.contact')
t('navbar.login')
t('navbar.logout')
t('navbar.register')

// Products
t('product.title')
t('product.addToCart')
t('product.price')
t('product.description')
t('product.viewDetails')
t('product.noProducts')

// Search
t('search.placeholder')
t('search.search')

// Auth
t('auth.welcome')
t('auth.logout')
t('auth.loginRequired')

// Menu
t('menu.categories')

// Categories
t('categories.electronics')
t('categories.clothing')
t('categories.books')
t('categories.home')
t('categories.sports')

// ============================================
// CHECKING LANGUAGE SUPPORT
// ============================================

// Supported languages:
// - English (en)
// - Persian (fa)

// Add new language in:
// 1. Create src/locales/[lang]/translation.json
// 2. Import in src/i18n/config.js
// 3. Add to LanguageSwitcher.tsx

// ============================================
// LANGUAGE PERSISTENCE
// ============================================

// Language preference is automatically saved to localStorage
// as "language" key. It persists across page refreshes.

// Manually set language:
localStorage.setItem('language', 'es')

// Retrieve saved language:
const savedLang = localStorage.getItem('language')  // "es"
