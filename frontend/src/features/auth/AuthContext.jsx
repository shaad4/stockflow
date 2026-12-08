import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import { refreshAccess } from '../../lib/axios'
import { endSession, getSession, startSession, subscribeSession } from '../../lib/session'
import { loginUser } from './api'

const AuthContext = createContext(null)

async function login(username, password) {
  const tokens = await loginUser(username, password)
  startSession(username, tokens)
}

export function AuthProvider({ children }) {
  const session = useSyncExternalStore(subscribeSession, getSession)

  useEffect(() => {
    if (getSession().isLoading) refreshAccess().catch(() => {})
  }, [])

  return (
    <AuthContext.Provider value={{ ...session, login, logout: endSession }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
