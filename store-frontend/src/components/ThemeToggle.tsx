import type { ReactElement } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

export default function ThemeToggle(): ReactElement {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      className="inline-flex items-center justify-center rounded-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 p-2 text-gray-900 dark:text-white transition-all duration-300 ease-out group"
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      {theme === 'light' ? (
        <Moon className="h-5 w-5 group-hover:scale-110 transition-transform duration-300 ease-out" />
      ) : (
        <Sun className="h-5 w-5 group-hover:scale-110 transition-transform duration-300 ease-out" />
      )}
    </button>
  )
}
