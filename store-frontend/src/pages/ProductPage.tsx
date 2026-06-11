import { useEffect, useState, type ReactElement } from 'react'
import { Link, useParams } from 'react-router-dom'
import apiService from '../services/apiService'
import type { ProductResponse } from '../types/api'

export default function ProductPage(): ReactElement {
  const { productId } = useParams() as { productId?: string }
  const [product, setProduct] = useState<ProductResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const id = Number(productId)
    if (!Number.isFinite(id) || id <= 0) {
      setError('Product not found')
      setLoading(false)
      return
    }

    const fetchProduct = async (): Promise<void> => {
      try {
        setLoading(true)
        setError(null)
        setProduct(await apiService.getProductById(id))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load product')
      } finally {
        setLoading(false)
      }
    }

    void fetchProduct()
  }, [productId])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <div className="h-96 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
          {error ?? 'Product not found'}
        </div>
      </div>
    )
  }

  const imageSrc = product.imageUrl
    ? apiService.getImageUrl(product.imageUrl)
    : `/images/products/${productId ?? 'default'}.jpg`

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="md:w-1/2 rounded-3xl overflow-hidden shadow-lg">
          <img src={imageSrc} alt={product.name} className="w-full h-full object-cover" />
        </div>
        <div className="md:w-1/2 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{product.name}</h1>
            {product.description && (
              <p className="text-gray-600 dark:text-gray-400 mt-3 whitespace-pre-line">
                {product.description}
              </p>
            )}
            <button className="rounded-2xl bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 transition">Add to cart</button>
          </div>
          <div className="rounded-3xl bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">More from this collection</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <Link
                  key={item}
                  to={`/products/${item}`}
                  className="block rounded-2xl border border-gray-200 dark:border-gray-700 p-4 hover:border-blue-500 transition"
                >
                  Product {item}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
