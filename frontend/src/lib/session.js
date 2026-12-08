import { queryClient } from './queryClient'

const storageKey = 'stockflow.session'
const listeners = new Set()

function readSavedSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey))
    return typeof saved?.refresh === 'string' && typeof saved?.username === 'string' ? saved : null
  } catch {
    return null
  }
}

let saved = readSavedSession()
let access = null
let revision = 0
let snapshot = { user: null, isLoading: Boolean(saved) }

function publish(user, isLoading = false) {
  snapshot = { user, isLoading }
  listeners.forEach(listener => listener())
}

function persist(value) {
  saved = value
  try {
    if (value) sessionStorage.setItem(storageKey, JSON.stringify(value))
    else sessionStorage.removeItem(storageKey)
  } catch {
    // Authentication can still work in memory when browser storage is unavailable.
  }
}

export function subscribeSession(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getSession = () => snapshot
export const getCredentials = () => ({ access, refresh: saved?.refresh, revision })

export function startSession(username, tokens) {
  revision++
  queryClient.clear()
  persist({ username, refresh: tokens.refresh })
  access = tokens.access
  publish({ username })
}

export function updateTokens(tokens) {
  if (tokens.refresh) persist({ ...saved, refresh: tokens.refresh })
  access = tokens.access
  if (!snapshot.user) publish({ username: saved.username })
}

export function endSession() {
  revision++
  access = null
  persist(null)
  queryClient.clear()
  publish(null)
}
