import { useEffect, useState, type ReactElement } from 'react'

export default function NavbarMenu(): ReactElement {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const menuButton = document.querySelector('#menu-button')
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (menuButton && !menuButton.contains(target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('click', handleClick)
    return () => {
      document.removeEventListener('click', handleClick)
    }
  }, [])

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        id="menu-button"
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="rounded-full bg-blue-600 p-3 text-white shadow-lg hover:bg-blue-700 transition"
      >
        Menu
      </button>
      {isOpen && (
        <div className="mt-2 rounded-2xl bg-white dark:bg-gray-900 p-4 shadow-xl w-64">
          <a href="/" className="block py-2 text-gray-900 dark:text-white hover:text-blue-600">
            Home
          </a>
          <a href="/products" className="block py-2 text-gray-900 dark:text-white hover:text-blue-600">
            Products
          </a>
          <a href="/profile" className="block py-2 text-gray-900 dark:text-white hover:text-blue-600">
            Profile
          </a>
          <a href="/cart" className="block py-2 text-gray-900 dark:text-white hover:text-blue-600">
            Cart
          </a>
        </div>
      )}
    </div>
  )
}
