import { useTranslation } from 'react-i18next'
import type { ChangeEvent, ReactElement } from 'react'

export default function LanguageSwitcher(): ReactElement {
  const { i18n } = useTranslation()

  const handleLanguageChange = (event: ChangeEvent<HTMLSelectElement>) => {
    localStorage.setItem('language', event.target.value)
    void i18n.changeLanguage(event.target.value)
  }

  return (
    <select
      value={i18n.language}
      onChange={handleLanguageChange}
      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-500/20"
    >
      <option value="en">English</option>
      <option value="fa">Farsi</option>
      <option value="fr">Français</option>
      <option value="es">Español</option>
    </select>
  )
}
