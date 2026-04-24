import type { ReactElement } from 'react'
import { Link, useParams } from 'react-router-dom'

export default function ProductPage(): ReactElement {
  const { productId } = useParams() as { productId?: string }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="md:w-1/2 rounded-3xl overflow-hidden shadow-lg">
          <img src={`/images/products/${productId ?? 'default'}.jpg`} alt="Product" className="w-full h-full object-cover" />
        </div>
        <div className="md:w-1/2 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-gray-900 p-6 shadow-sm">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Product {productId}</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-3">An amazing product description to help customers discover the best features and benefits available.</p>
            <p className="text-2xl font-semibold text-blue-600 dark:text-blue-400 mt-4">$99.99</p>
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
