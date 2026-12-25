import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
})

export const AUTH_REQUIRED_EVENT = 'finagent:auth-required'

const AUTH_STORAGE_KEYS = [
  'finagent_token',
  'finagent_full_name',
  'finagent_email',
  'finagent_role',
]

export function getStoredAuthUser() {
  if (typeof window === 'undefined') return null
  const token = window.localStorage.getItem('finagent_token')
  if (!token) return null

  return {
    fullName: window.localStorage.getItem('finagent_full_name') ?? '',
    email: window.localStorage.getItem('finagent_email') ?? '',
    role: window.localStorage.getItem('finagent_role') ?? '',
  }
}

export function saveAuthSession(authResponse) {
  if (typeof window === 'undefined' || !authResponse?.token) {
    throw new Error('The authentication response did not include a token.')
  }

  window.localStorage.setItem('finagent_token', authResponse.token)
  window.localStorage.setItem('finagent_full_name', authResponse.fullName ?? '')
  window.localStorage.setItem('finagent_email', authResponse.email ?? '')
  window.localStorage.setItem('finagent_role', authResponse.role ?? '')

  return {
    fullName: authResponse.fullName ?? '',
    email: authResponse.email ?? '',
    role: authResponse.role ?? '',
  }
}

export function clearAuthStorage() {
  if (typeof window === 'undefined') return
  AUTH_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key))
}

api.interceptors.request.use((config) => {
  const token =
    typeof window === 'undefined'
      ? null
      : window.localStorage.getItem('finagent_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if ([401, 403].includes(error.response?.status)) {
      clearAuthStorage()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(AUTH_REQUIRED_EVENT))
      }
    }
    return Promise.reject(error)
  },
)

export async function loginUser({ email, password }) {
  const { data } = await api.post('/auth/login', { email, password })
  return data
}

export async function registerUser({ fullName, email, password }) {
  const { data } = await api.post('/auth/register', { fullName, email, password })
  return data
}

export async function getExpenses() {
  const { data } = await api.get('/expenses')
  return data
}

export async function addExpense(data) {
  const response = await api.post('/expenses', data)
  return response.data
}

export async function updateExpense(id, data) {
  const { data: responseData } = await api.put(
    `/expenses/${encodeURIComponent(id)}`,
    data,
  )
  return responseData
}

export async function deleteExpense(id) {
  const { data } = await api.delete(`/expenses/${encodeURIComponent(id)}`)
  return data
}

export async function getSummary() {
  const { data } = await api.get('/expenses/summary')
  return data
}

export async function uploadCsv(file) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post('/expenses/upload-csv', formData)
  return data
}

export async function analyzeFinances(query) {
  const { data } = await api.post('/ai/analyze', { query })
  return data
}
