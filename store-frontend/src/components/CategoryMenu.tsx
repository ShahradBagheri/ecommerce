import { useState, useRef, useEffect, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import apiService from '../services/apiService'

interface Category {
  id: number
  name: string
  nameAr?: string
}

interface Subcategory {
  id: number
  name: string
  nameAr?: string
  categoryId?: number
  category?: {
    id: number
    name: string
  }
}

const CategoryMenu = (): ReactElement => {
  const { t, i18n } = useTranslation()
  const [showMenu, setShowMenu] = useState<boolean>(false)
  const [activeCategory, setActiveCategory] = useState<number | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<Subcategory[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const hoverTimeoutRef = useRef<number | null>(null)
  const closeTimeoutRef = useRef<number | null>(null)
  const isRTL = i18n.language === 'fa'

  // Fetch categories from backend
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiService.getCategories()
        if (data && data.length > 0) {
          setCategories(data)
          setActiveCategory(data[0].id)
          await fetchSubcategoriesForCategory(data[0].id)
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchCategories()
  }, [])

  // Fetch subcategories for a specific category
  const fetchSubcategoriesForCategory = async (categoryId: number): Promise<void> => {
    try {
      const data = await apiService.getSubcategories()
      const filtered = data && Array.isArray(data) 
        ? data.filter((sub: Subcategory) => sub.categoryId === categoryId || sub.category?.id === categoryId)
        : []
      setSubcategories(filtered)
    } catch (error) {
      console.error('Failed to fetch subcategories:', error)
      setSubcategories([])
    }
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    }
  }, [])

  const handleMouseEnter = (categoryId: number): void => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
    hoverTimeoutRef.current = window.setTimeout(() => {
      setActiveCategory(categoryId)
      fetchSubcategoriesForCategory(categoryId)
    }, 50)
  }

  const handleMouseLeave = (): void => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
  }

  const handleMenuMouseLeave = (): void => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
    closeTimeoutRef.current = window.setTimeout(() => {
      setShowMenu(false)
    }, 150)
  }

  const handleMenuMouseEnter = (): void => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    setShowMenu(true)
  }

  const getActiveCategory = (): Category | undefined => categories.find((c: Category) => c.id === activeCategory)

  return (
    <div 
      ref={menuRef} 
      className="relative"
      onMouseEnter={handleMenuMouseEnter}
      onMouseLeave={handleMenuMouseLeave}
    >
      <button
        onClick={() => setShowMenu(!showMenu)}
        className={`flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors duration-300 ease-out ${
          isRTL ? 'flex-row-reverse' : ''
        }`}
      >
        {t('navbar.categories')}
        <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showMenu ? 'rotate-180' : ''} ${
          isRTL ? 'scale-x-[-1]' : ''
        }`} />
      </button>

      {showMenu && (
        <div className={`absolute top-full mt-2 bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-4 z-50 flex gap-6 min-w-max ${
          isRTL ? 'right-0' : 'left-0'
        }`}>
          {isLoading ? (
            <div className="p-4 text-center text-gray-600 dark:text-gray-400">
              {t('common.loading')}
            </div>
          ) : (
            <>
              {/* Categories Column */}
              <div className="flex flex-col gap-2 w-48">
                <h4 className={`text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                  {t('navbar.categories')}
                </h4>
                {categories.length > 0 ? (
                  <div className="flex flex-col gap-1 max-h-80 overflow-y-auto">
                    {categories.map((category) => (
                      <button
                        key={category.id}
                        onMouseEnter={() => handleMouseEnter(category.id)}
                        onMouseLeave={handleMouseLeave}
                        onClick={() => {
                          window.location.href = `/products?category=${category.id}`
                          setShowMenu(false)
                        }}
                        className={`rounded-lg border p-2 text-sm transition-all duration-200 ${
                          isRTL ? 'text-right' : 'text-left'
                        } ${
                          activeCategory === category.id
                            ? 'bg-blue-50 dark:bg-blue-900 border-blue-300 dark:border-blue-600 text-blue-900 dark:text-blue-100'
                            : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {isRTL ? category.nameAr || category.name : category.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-gray-600 dark:text-gray-400">
                    {t('common.noCategories')}
                  </div>
                )}
              </div>

              {/* Divider */}
              {subcategories.length > 0 && <div className="w-px bg-gray-200 dark:bg-gray-700"></div>}

              {/* Subcategories Column */}
              {subcategories.length > 0 && (
                <div className="flex flex-col gap-2 w-48">
                  <h4 className={`text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase ${isRTL ? 'text-right' : 'text-left'}`}>
                    {getActiveCategory()?.name || getActiveCategory()?.nameAr}
                  </h4>
                  <div className="flex flex-col gap-1 max-h-80 overflow-y-auto">
                    {subcategories.map((sub) => (
                      <a
                        key={sub.id}
                        href={`/products?subcategory=${sub.id}`}
                        onClick={() => setShowMenu(false)}
                        className={`rounded-lg border border-transparent p-2 text-sm transition-all duration-200 text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900 hover:text-blue-900 dark:hover:text-blue-100 hover:border-blue-300 dark:hover:border-blue-600 ${
                          isRTL ? 'text-right' : 'text-left'
                        }`}
                      >
                        {isRTL ? sub.nameAr || sub.name : sub.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default CategoryMenu
