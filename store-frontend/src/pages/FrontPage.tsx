import { useState, useEffect, type ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import Slideshow from '../components/Slideshow'
import MiniShowcase from '../components/MiniShowcase'
import ProductGroup from '../components/ProductGroup'
import apiService from '../services/apiService'
import { ShowcaseItemResponse, ProductCardResponse, SubcategoryResponse } from '../types/api'
import { ProductCardSlider } from '../components/ProductCardSlider'
import { useStoreSettings } from '../hooks/useStoreSettings'

interface Slide {
  image: string;
  alt: string;
  link?: string;
}

export default function FrontPage(): ReactElement {
  const { t, i18n } = useTranslation()
  const { settings } = useStoreSettings()
  const [slides, setSlides] = useState<Slide[]>([])
  const [, setLoading] = useState<boolean>(true)
  const [newProducts, setNewProducts] = useState<ProductCardResponse[]>([])
  const [sellerProducts, setSellerProducts] = useState<ProductCardResponse[]>([])
  const [subcategoryGroups, setSubcategoryGroups] = useState<Array<{ id: number; title: string; products: ProductCardResponse[] }>>([])
  const isRTL = i18n.language === 'fa'
  const storeName = settings?.storeName || 'Blueberry Store'

  useEffect(() => {
    const fetchAllData = async (): Promise<void> => {
      try {
        // Fetch showcase items for slideshow
        const showcaseItems: ShowcaseItemResponse[] = await apiService.getShowcaseItems(false)
        const transformedSlides: Slide[] = showcaseItems.map((item: ShowcaseItemResponse) => ({
          image: apiService.getImageUrl(item.imageUrl),
          alt: item.product?.name || 'Showcase Item',
          link: item.product ? `/product/${item.product.id}` : undefined
        }))
        setSlides(transformedSlides)

        // Fetch new products
        const newProductsResponse = await apiService.getTop10NewProductCards()
        setNewProducts(newProductsResponse.content || [])

        // Fetch top seller products
        const sellerProductsResponse = await apiService.getTop10SellerProductCards()
        setSellerProducts(sellerProductsResponse.content || [])

        // Fetch subcategories and get products for top 3
        const subcategories: SubcategoryResponse[] = await apiService.getSubcategories()
        const topThreeSubcategories = subcategories.slice(0, 3)
        
        const subcategoryProductsPromises = topThreeSubcategories.map(async (subcategory) => {
          try {
            const productsResponse = await apiService.getTop10ProductsInSubcategory(subcategory.id)
            return {
              id: subcategory.id,
              title: subcategory.name,
              products: productsResponse.content || []
            }
          } catch (error) {
            console.error(`Failed to fetch products for subcategory ${subcategory.name}:`, error)
            return {
              id: subcategory.id,
              title: subcategory.name,
              products: []
            }
          }
        })

        const subcategoryGroups = await Promise.all(subcategoryProductsPromises)
        setSubcategoryGroups(subcategoryGroups)
      } catch (error) {
        console.error('Failed to fetch front page data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAllData()
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 lg:px-6">
      <section className={`mb-10 ${isRTL ? 'text-right' : 'text-left'}`}>
        <div className={`max-w-3xl space-y-4 ${isRTL ? 'mr-0 ml-auto' : 'ml-0 mr-auto'}`}>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
            {t('footer.brandLabel')}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl">
            {storeName}
          </h1>
          <p className="text-sm leading-7 text-gray-600 dark:text-gray-300 sm:text-base">
            {t('footer.description')}
          </p>
        </div>

        <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <Slideshow slides={slides} autoplay={true} autoplayInterval={5000} />
        </div>
      </section>

      <ProductCardSlider title={t('product.newProducts')} products={newProducts} />

      <section className="mt-8 rounded-[2rem] border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
        <MiniShowcase />
      </section>

      <section className="mt-8 rounded-[2rem] border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('navbar.products')}</h2>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {subcategoryGroups.slice(0, 3).map((group, index) => (
            <ProductGroup
              key={index}
              products={group.products}
              title={group.title}
              showMoreLink={`/products?subcategory=${group.id}`}
            />
          ))}
        </div>
      </section>

      <ProductCardSlider title={t('product.topSellers')} products={sellerProducts} />
    </div>
  )
}
