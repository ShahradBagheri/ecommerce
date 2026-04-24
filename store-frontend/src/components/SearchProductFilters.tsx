import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { CategoryResponse, SubcategoryResponse } from '../types/api'

type SearchProductFiltersProps = {
  initialQuery: string
  initialCategoryId?: number
  initialSubcategoryId?: number
  categories: CategoryResponse[]
  subcategories: SubcategoryResponse[]
  loading: boolean
  onApply: (filters: { query: string; categoryId?: number; subcategoryId?: number }) => void
}

function parseOptionalNumber(value: string): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

export default function SearchProductFilters({
  initialQuery,
  initialCategoryId,
  initialSubcategoryId,
  categories,
  subcategories,
  loading,
  onApply
}: SearchProductFiltersProps): ReactElement {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.language === 'fa'
  const [query, setQuery] = useState(initialQuery)
  const [categoryId, setCategoryId] = useState(initialCategoryId ? String(initialCategoryId) : '')
  const [subcategoryId, setSubcategoryId] = useState(initialSubcategoryId ? String(initialSubcategoryId) : '')

  useEffect(() => {
    setQuery(initialQuery)
  }, [initialQuery])

  useEffect(() => {
    setCategoryId(initialCategoryId ? String(initialCategoryId) : '')
  }, [initialCategoryId])

  useEffect(() => {
    setSubcategoryId(initialSubcategoryId ? String(initialSubcategoryId) : '')
  }, [initialSubcategoryId])

  const visibleSubcategories = useMemo(() => {
    if (!categoryId) return subcategories
    return subcategories.filter((subcategory) => {
      return subcategory.categoryId === Number(categoryId)
    })
  }, [categoryId, subcategories])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply({
      query: query.trim(),
      categoryId: parseOptionalNumber(categoryId),
      subcategoryId: parseOptionalNumber(subcategoryId)
    })
  }

  const handleReset = () => {
    setQuery('')
    setCategoryId('')
    setSubcategoryId('')
    onApply({ query: '' })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`mb-6 rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 ${
        isRTL ? 'text-right' : 'text-left'
      }`}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t('search.productName')}</span>
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('search.placeholder')}
            className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition-colors focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t('search.category')}</span>
          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value)
              setSubcategoryId('')
            }}
            className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition-colors focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">{t('search.allCategories')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{t('search.subcategory')}</span>
          <select
            value={subcategoryId}
            onChange={(event) => setSubcategoryId(event.target.value)}
            disabled={loading || visibleSubcategories.length === 0}
            className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition-colors focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">{t('search.allSubcategories')}</option>
            {visibleSubcategories.map((subcategory) => (
              <option key={subcategory.id} value={subcategory.id}>
                {subcategory.name}
              </option>
            ))}
          </select>
        </label>

        <div className={`flex items-end gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button
            type="submit"
            className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            {t('search.search')}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            {t('search.clear')}
          </button>
        </div>
      </div>
    </form>
  )
}
