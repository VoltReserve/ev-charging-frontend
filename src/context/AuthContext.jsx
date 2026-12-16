/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setAuthToken } from '../lib/api'
import { syncPushSubscription } from '../lib/pushNotifications'

const STORAGE_KEY = 'ev-auth-session-v1'

const AuthContext = createContext(null)

const loadSession = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : null
  } catch {
    return null
  }
}

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(loadSession)

  useEffect(() => {
    setAuthToken(session?.token ?? null)
    if (session) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
      void syncPushSubscription(session.role)
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [session])

  const loginUser = useCallback(({ token, user }) => {
    setSession({ token, user, role: 'user' })
  }, [])

  const loginAdmin = useCallback(({ token, admin }) => {
    setSession({ token, admin, role: 'admin' })
  }, [])

  const updateUser = useCallback((updatedUser) => {
    setSession((prev) => (prev ? { ...prev, user: { ...prev.user, ...updatedUser } } : prev))
  }, [])

  const logout = useCallback(() => {
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      session,
      token: session?.token ?? null,
      role: session?.role ?? null,
      user: session?.user ?? null,
      admin: session?.admin ?? null,
      isUser: session?.role === 'user',
      isAdmin: session?.role === 'admin',
      loginUser,
      loginAdmin,
      updateUser,
      logout,
    }),
    [session, loginUser, loginAdmin, updateUser, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
