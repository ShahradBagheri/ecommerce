import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react'
import apiService from '../services/apiService'
import { useAuth } from './AuthContext'
import type { AddCartItemRequest, CartResponse } from '../types/api'

interface CartContextType {
  cart: CartResponse | null
  loading: boolean
  error: string | null
  isDrawerOpen: boolean
  itemCount: number
  subtotal: number
  addItem: (item: AddCartItemRequest) => Promise<CartResponse>
  refreshCart: () => Promise<void>
  openDrawer: () => void
  closeDrawer: () => void
}

const CartContext = createContext<CartContextType | null>(null)

interface CartProviderProps {
  children: ReactNode
}

export function CartProvider({ children }: CartProviderProps): ReactElement {
  const { isAuthenticated } = useAuth()
  const [cart, setCart] = useState<CartResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const refreshCart = useCallback(async (): Promise<void> => {
    if (!isAuthenticated) {
      setCart(null)
      return
    }

    try {
      setLoading(true)
      setError(null)
      setCart(await apiService.getCart())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cart')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    void refreshCart()
  }, [refreshCart])

  const addItem = useCallback(async (item: AddCartItemRequest): Promise<CartResponse> => {
    const updatedCart = await apiService.addToCart(item)
    setCart(updatedCart)
    return updatedCart
  }, [])

  const itemCount = useMemo(() => {
    return cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0
  }, [cart])

  const subtotal = useMemo(() => {
    return cart?.items.reduce((total, item) => total + item.quantity * (item.pricePerUnit ?? 0), 0) ?? 0
  }, [cart])

  const value: CartContextType = {
    cart,
    loading,
    error,
    isDrawerOpen,
    itemCount,
    subtotal,
    addItem,
    refreshCart,
    openDrawer: () => setIsDrawerOpen(true),
    closeDrawer: () => setIsDrawerOpen(false)
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart(): CartContextType {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within CartProvider')
  }
  return context
}
