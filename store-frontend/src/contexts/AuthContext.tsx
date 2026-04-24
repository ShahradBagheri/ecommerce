import { createContext, useContext, useState, useCallback, type ReactNode, type ReactElement } from 'react'
import apiService from '../services/apiService'
import { User, LoginRequest, SignupRequest } from '../types/api'

interface AuthContextType {
  user: User | null
  loading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<User>
  signup: (name: string, email: string, password: string) => Promise<User>
  logout: () => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps): ReactElement {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.login({ email, password } as LoginRequest)
      const userData: User = {
        id: response.user?.id || '1',
        email,
        name: response.user?.name || email.split('@')[0]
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

  const signup = useCallback(async (name: string, email: string, password: string): Promise<User> => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.signup({ name, email, password } as SignupRequest)
      const userData: User = {
        id: response.user?.id || '1',
        email,
        name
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
    }
  }, [])

  const value: AuthContextType = {
    user,
    loading,
    error,
    login,
    signup,
    logout,
    isAuthenticated: !!user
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