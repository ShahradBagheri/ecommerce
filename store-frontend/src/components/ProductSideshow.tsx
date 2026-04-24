import { useEffect, useMemo, useState, type ReactElement } from 'react'

type Product = {
  id: string | number
  name: string
  href: string
  price: string
  imageSrc: string
  imageAlt: string
  rating?: number
}

type ProductSideshowProps = {
  products?: Product[]
  title?: string
}

export default function ProductSideshow({
  products = [],
  title = 'Featured Products'
}: ProductSideshowProps): ReactElement {
  const [visibleProducts, setVisibleProducts] = useState<Product[]>([])

  const slideCount = useMemo(() => Math.min(products.length, 5), [products])

  useEffect(() => {
    setVisibleProducts(products.slice(0, slideCount))
  }, [products, slideCount])

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h2>
        <a href="/products" className="text-sm text-blue-600 hover:text-blue-700">
          Browse all
        </a>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {visibleProducts.map((product) => (
          <article key={product.id} className="rounded-3xl bg-white dark:bg-gray-900 shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            <a href={product.href} className="block">
              <img src={product.imageSrc} alt={product.imageAlt} className="h-48 w-full object-cover" />
            </a>
            <div className="p-4">
              <a href={product.href} className="block text-base font-semibold text-gray-900 dark:text-white mb-2">
                {product.name}
              </a>
              <p className="text-sm text-gray-500 dark:text-gray-400">{product.price}</p>
              <div className="mt-3 flex items-center gap-1 text-yellow-500">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <span key={idx} className={idx < (product.rating ?? 0) ? 'text-yellow-400' : 'text-gray-300'}>★</span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
