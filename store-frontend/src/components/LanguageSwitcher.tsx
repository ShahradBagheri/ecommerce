import { useTranslation } from 'react-i18next'
import type { ChangeEvent, ReactElement } from 'react'

export default function LanguageSwitcher(): ReactElement {
  const { i18n } = useTranslation()

  const handleLanguageChange = (event: ChangeEvent<HTMLSelectElement>) => {
    void i18n.changeLanguage(event.target.value)
  }

  return (
    <select
      value={i18n.language}
      onChange={handleLanguageChange}
      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
    >
      <option value="en">English</option>
      <option value="fa">Farsi</option>
      <option value="es">Español</option>
    </select>
  )
}
