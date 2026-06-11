import { createContext, useContext, useEffect, useState, useCallback, type ReactNode, type ReactElement } from 'react'
import apiService from '../services/apiService'
import { User, LoginRequest, SignupRequest } from '../types/api'

interface AuthContextType {
  user: User | null
  loading: boolean
  error: string | null
  login: (identifier: string, password: string) => Promise<User>
  signup: (phoneNumber: string, password: string, email?: string, address?: string) => Promise<User>
  logout: () => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps): ReactElement {
  const [user, setUser] = useState<User | null>(() => {
    const rawUser = localStorage.getItem('authUser')

    if (!rawUser) {
      return null
    }

    try {
      return JSON.parse(rawUser) as User
    } catch {
      localStorage.removeItem('authUser')
      return null
    }
  })
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      localStorage.setItem('authUser', JSON.stringify(user))
      return
    }

    localStorage.removeItem('authUser')
  }, [user])

  const login = useCallback(async (identifier: string, password: string): Promise<User> => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.login({
        identifier,
        password,
        userAgent: window.navigator.userAgent
      } as LoginRequest)

      const userData: User = {
        id: String(response.user?.id || identifier),
        email: response.user?.email || undefined,
        name: response.user?.phoneNumber || response.user?.username || identifier,
        phoneNumber: response.user?.phoneNumber || undefined
      }
      setUser(userData)
      return userData
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const signup = useCallback(async (
    phoneNumber: string,
    password: string,
    email?: string,
    address?: string
  ): Promise<User> => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.signup({
        phoneNumber,
        password,
        email: email || undefined,
        address: address || undefined,
        userAgent: window.navigator.userAgent
      } as SignupRequest)

      const userData: User = {
        id: String(response.user?.id || phoneNumber),
        email: response.user?.email || email || undefined,
        name: response.user?.phoneNumber || phoneNumber,
        phoneNumber: response.user?.phoneNumber || phoneNumber
      }
      setUser(userData)
      return userData
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Signup failed'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiService.logout()
    } catch (error) {
      console.error('Logout API call failed:', error)
    } finally {
      setUser(null)
      setError(null)
      localStorage.removeItem('authUser')
    }
  }, [])

  const value: AuthContextType = {
    user,
    loading,
    error,
    login,
    signup,
    logout,
    isAuthenticated: !!user || apiService.isAuthenticated()
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
