import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiRequest, getToken, onUnauthorized, setLastPhone, setToken, type PublicUser } from '../api/client'

interface AuthState {
  user: PublicUser | null
  loading: boolean
  login: (phone: string, password: string) => Promise<PublicUser>
  register: (phone: string, code: string, password: string) => Promise<PublicUser>
  logout: () => void
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>
  refresh: () => Promise<void>
  hasPermission: (code: string) => boolean
  canAccessAdmin: boolean
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const data = await apiRequest<{ user: PublicUser }>('/v1/auth/me')
      setUser(data.user)
    } catch {
      setUser(null)
      setToken('')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => onUnauthorized(() => setUser(null)), [])

  const login = useCallback(async (phone: string, password: string) => {
    const data = await apiRequest<{ token: string; user: PublicUser }>('/v1/auth/login', {
      method: 'POST',
      body: { phone, password },
      auth: false,
    })
    setToken(data.token)
    setLastPhone(phone)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (phone: string, code: string, password: string) => {
    const data = await apiRequest<{ token: string; user: PublicUser }>('/v1/auth/register', {
      method: 'POST',
      body: { phone, code, password },
      auth: false,
    })
    setToken(data.token)
    setLastPhone(phone)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    setToken('')
    setUser(null)
  }, [])

  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => {
    try {
      const data = await apiRequest<{ token: string; user: PublicUser }>('/v1/auth/change-password', {
        method: 'POST',
        body: { oldPassword, newPassword },
      })
      setToken(data.token)
      setUser(data.user)
    } catch (err) {
      if (!getToken()) setUser(null)
      throw err
    }
  }, [])

  const hasPermission = useCallback(
    (code: string) => !!user && (user.roles.includes('SUPER_ADMIN') || user.permissions.includes(code)),
    [user],
  )

  const canAccessAdmin = !!user && (user.roles.includes('SUPER_ADMIN') || user.permissions.length > 0)

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, changePassword, refresh, hasPermission, canAccessAdmin }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
