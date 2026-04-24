import type { ReactElement } from 'react'
import { ShoppingCart } from 'lucide-react'

export default function CartIcon(): ReactElement {
  return (
    <a href="/cart" className="relative inline-flex items-center justify-center rounded-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-900 dark:text-white transition-all duration-300 ease-out group">
      <ShoppingCart className="h-5 w-5 group-hover:scale-110 transition-transform duration-300 ease-out" />
      <span className="absolute top-0 right-0 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-500 hover:bg-red-600 rounded-full shadow-lg transition-all duration-200">
        0
      </span>
    </a>
  )
}
