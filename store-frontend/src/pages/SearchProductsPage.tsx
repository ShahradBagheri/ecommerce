import { useEffect, useMemo, useState, type ReactElement } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import PaginatedProductGrid from '../components/PaginatedProductGrid'
import SearchProductFilters from '../components/SearchProductFilters'
import apiService from '../services/apiService'
import {
  type CategoryResponse,
  type Page,
  type ProductCardResponse,
  type SubcategoryResponse
} from '../types/api'

const PAGE_SIZE = 15

function toPositiveNumber(value: string | null): number | undefined {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

export default function SearchProductsPage(): ReactElement {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [productsPage, setProductsPage] = useState<Page<ProductCardResponse> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [subcategories, setSubcategories] = useState<SubcategoryResponse[]>([])
  const [filtersLoading, setFiltersLoading] = useState(true)

  const query = searchParams.get('q')?.trim() ?? ''
  const categoryId = toPositiveNumber(searchParams.get('category'))
  const subcategoryId = toPositiveNumber(searchParams.get('subcategory'))
  const currentPage = Math.max(0, Number(searchParams.get('page') ?? '1') - 1 || 0)
  const isRTL = i18n.language === 'fa'

  useEffect(() => {
    const fetchFilters = async (): Promise<void> => {
      try {
        setFiltersLoading(true)
        const [categoryResponse, subcategoryResponse] = await Promise.all([
          apiService.getCategories(),
          apiService.getSubcategories()
        ])
        setCategories(categoryResponse)
        setSubcategories(subcategoryResponse)
      } catch (err) {
        console.error('Failed to load filter data:', err)
      } finally {
        setFiltersLoading(false)
      }
    }

    void fetchFilters()
  }, [])

  useEffect(() => {
    const fetchProducts = async (): Promise<void> => {
      try {
        setLoading(true)
        setError(null)

        const response = await apiService.getProductCards(
          {
            name: query || undefined,
            categoryId,
            subcategoryId
          },
          {
            page: currentPage,
            size: PAGE_SIZE
          }
        )

        setProductsPage(response)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load products'
        setError(message)
        setProductsPage(null)
      } finally {
        setLoading(false)
      }
    }

    void fetchProducts()
  }, [categoryId, currentPage, query, subcategoryId])

  const activeFilters = useMemo(() => {
    const filters: string[] = []
    if (query) filters.push(`"${query}"`)
    if (categoryId) filters.push(`category #${categoryId}`)
    if (subcategoryId) filters.push(`subcategory #${subcategoryId}`)
    return filters
  }, [categoryId, query, subcategoryId])

  const handlePageChange = (page: number) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('page', String(page + 1))
    setSearchParams(nextParams)
  }

  const handleApplyFilters = (filters: { query: string; categoryId?: number; subcategoryId?: number }) => {
    const nextParams = new URLSearchParams()

    if (filters.query) nextParams.set('q', filters.query)
    if (filters.categoryId) nextParams.set('category', String(filters.categoryId))
    if (filters.subcategoryId) nextParams.set('subcategory', String(filters.subcategoryId))

    setSearchParams(nextParams)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-6">
      <SearchProductFilters
        initialQuery={query}
        initialCategoryId={categoryId}
        initialSubcategoryId={subcategoryId}
        categories={categories}
        subcategories={subcategories}
        loading={filtersLoading}
        onApply={handleApplyFilters}
      />

      <PaginatedProductGrid
        products={productsPage?.content ?? []}
        loading={loading}
        error={error}
        currentPage={productsPage?.number ?? currentPage}
        totalPages={productsPage?.totalPages ?? 0}
        onPageChange={handlePageChange}
        onProductClick={(productId) => navigate(`/product/${productId}`)}
        emptyMessage={t('product.noProducts')}
      />
    </div>
  )
}
