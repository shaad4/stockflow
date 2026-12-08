import { publicApi } from '../../lib/axios'

export async function loginUser(username, password) {
  const { data } = await publicApi.post('/auth/login/', { username, password })
  return data
}

export async function registerUser(details) {
  const { data } = await publicApi.post('/auth/register/', details)
  return data
}
