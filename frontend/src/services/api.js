import axios from 'axios'

const api = axios.create({
 baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api"
})

export async function getExpenses() {
  const { data } = await api.get('/expenses')
  return data
}

export async function addExpense(data) {
  const response = await api.post('/expenses', data)
  return response.data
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
