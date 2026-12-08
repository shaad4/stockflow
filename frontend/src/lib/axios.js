import axios from 'axios'
import { endSession, getCredentials, updateTokens } from './session'

const options = {
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  timeout: 20_000,
}

export const publicApi = axios.create(options)
export const api = axios.create(options)
export default api

let refreshing = null

export function refreshAccess() {
  const { refresh, revision } = getCredentials()
  if (!refresh) return Promise.reject(new Error('Session ended'))
  if (refreshing?.revision === revision) return refreshing.promise

  const promise = publicApi.post('/auth/refresh/', { refresh })
    .then(({ data }) => {
      if (getCredentials().revision !== revision) throw new Error('Session changed')
      updateTokens(data)
    })
    .catch(error => {
      if (getCredentials().revision === revision) endSession()
      throw error
    })
    .finally(() => {
      if (refreshing?.revision === revision) refreshing = null
    })
  refreshing = { revision, promise }
  return promise
}

api.interceptors.request.use(config => {
  const { access, revision } = getCredentials()
  if (config.retried && config.sessionRevision !== revision) {
    throw new axios.CanceledError('Session changed')
  }
  config.sessionRevision = revision
  if (access) config.headers.Authorization = `Bearer ${access}`
  else delete config.headers.Authorization
  return config
})

api.interceptors.response.use(response => response, async error => {
  const config = error.config
  const { access, refresh, revision } = getCredentials()
  // DRF rejects the access token before entering the view, so this one replay
  // cannot duplicate an inventory mutation that reached the database.
  if (error.response?.status !== 401 || !config || config.retried || !refresh ||
      config.sessionRevision !== revision) throw error
  config.retried = true
  if (config.headers.Authorization === `Bearer ${access}` || !access) await refreshAccess()
  if (getCredentials().revision !== revision) throw error
  return api.request(config)
})
