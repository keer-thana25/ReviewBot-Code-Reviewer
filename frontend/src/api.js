// api.js — all backend calls
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api'

function getToken() { return localStorage.getItem('token') }
function authHeaders() {
  const t = getToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

async function handleResponse(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed: ${res.status}`)
  }
  if (res.status === 204) return null
  return res.json()
}

export async function signup(name, email, password, confirmPassword) {
  const res = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, confirm_password: confirmPassword }),
  })
  return handleResponse(res)
}

export async function signin(email, password) {
  const res = await fetch(`${API_BASE}/auth/signin`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return handleResponse(res)
}

export async function getMe() {
  const res = await fetch(`${API_BASE}/auth/me`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function createReview(code, title) {
  const form = new FormData()
  form.append('code', code)
  if (title) form.append('title', title)
  const res = await fetch(`${API_BASE}/reviews`, {
    method: 'POST', headers: authHeaders(), body: form,
  })
  return handleResponse(res)
}

export async function uploadReview(file, title) {
  const form = new FormData()
  form.append('file', file)
  if (title) form.append('title', title)
  const res = await fetch(`${API_BASE}/reviews`, {
    method: 'POST', headers: authHeaders(), body: form,
  })
  return handleResponse(res)
}

export async function listReviews() {
  const res = await fetch(`${API_BASE}/reviews`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function getReview(id) {
  const res = await fetch(`${API_BASE}/reviews/${id}`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function deleteReview(id) {
  const res = await fetch(`${API_BASE}/reviews/${id}`, {
    method: 'DELETE', headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function retryAiReview(id) {
  const res = await fetch(`${API_BASE}/reviews/${id}/retry-ai`, {
    method: 'POST', headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function getStats() {
  const res = await fetch(`${API_BASE}/stats`, { headers: authHeaders() })
  return handleResponse(res)
}
