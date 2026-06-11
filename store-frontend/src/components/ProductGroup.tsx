import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { ProductCard } from './ProductCard'
import { ProductCardResponse } from '../types/api'

type ProductGroupProps = {
  products?: ProductCardResponse[]
  title?: string
  showMoreLink?: string
}

export default function ProductGroup({
  products = [],
  title = '',
  showMoreLink = '#'
}: ProductGroupProps): ReactElement {
  const { t,i18n } = useTranslation()
  const isRTL = i18n.language === 'fa'

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
        {title}
      </h3>

      <div className="relative border border-gray-300 dark:border-gray-700 rounded-lg flex-1">
        
        {/* content padding stays separate */}
        <div className="p-3 flex flex-col h-full pb-10">
          
          <div className="grid grid-cols-3 grid-rows-2 gap-2 flex-1 min-w-0">
            {products.slice(0, 6).map((product) => {
              const basePrice = product.basePrice
              const salePrice = product.salePrice
              const discount =
                basePrice > 0 && salePrice !== null && salePrice < basePrice
                  ? Math.round(((basePrice - salePrice) / basePrice) * 100)
                  : 0

              return (
                <ProductCard
                  key={product.productId}
                  productId={product.productId}
                  productName={product.productName}
                  productDescription={product.productDescription}
                  productImageUrl={product.productImageUrl}
                  basePrice={basePrice}
                  salePrice={salePrice}
                  discountPercentage={discount}
                  hasStock={product.hasStock ?? true}
                  size="tiny"
                  onClick={() => {

                  }}
                />
              )
            })}
          </div>
        </div>

        {/* TRUE OUTER BORDER FOOTER */}
        <a
          href={showMoreLink}
          className={`absolute bottom-0 ${
            isRTL ? 'left-0' : 'right-0'
          } translate-y-1/2 bg-white dark:bg-gray-900 px-3 py-2 inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium text-sm rounded-tl-md rounded-tr-md`}
        >
          {t('common.more')}
          {isRTL ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </a>

      </div>
    </div>
  )
}
