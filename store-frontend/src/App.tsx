import { useEffect, type ReactElement } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import './App.css'

// Layouts
import Layout from './layout/Layout'

// Pages
import FrontPage from './pages/FrontPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ProductPage from './pages/ProductPage'
import SearchProductsPage from './pages/SearchProductsPage'
import CheckoutPage from './pages/CheckoutPage'
import ProfilePage from './pages/ProfilePage'

function App(): ReactElement {
  const { i18n, t } = useTranslation()

  useEffect(() => {
    const htmlElement = document.documentElement
    if (i18n.language === 'fa') {
      htmlElement.setAttribute('dir', 'rtl')
      htmlElement.setAttribute('lang', 'fa')
    } else {
      htmlElement.setAttribute('dir', 'ltr')
      htmlElement.setAttribute('lang', i18n.language)
    }
  }, [i18n.language])

  return (
    <Router>
      <Routes>
        {/* Routes with Layout (navbar, menu, footer) */}
        <Route element={<Layout />}>
          <Route path="/" element={<FrontPage />} />
          <Route path="/product/:productId" element={<ProductPage />} />
          <Route path="/products" element={<SearchProductsPage />} />
          <Route path="/search" element={<SearchProductsPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/privacy-policy" element={<section className="max-w-3xl mx-auto p-6 text-gray-900 dark:text-white"><h1 className="text-3xl font-bold mb-4">{t('cart.privacyPolicy')}</h1><p>{t('cart.privacyPlaceholder')}</p></section>} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Routes without Layout (auth pages) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signin" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Routes>
    </Router>
  )
}

export default App
