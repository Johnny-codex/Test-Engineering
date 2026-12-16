async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`)
    error.errors = data?.errors || []
    throw error
  }
  return data
}

export function fetchSummary() {
  return request('/api/summary')
}

export function fetchItems() {
  return request('/api/items')
}

export function createItem(payload) {
  return request('/api/items', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateItem(id, payload) {
  return request(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
}

export function deleteItem(id) {
  return request(`/api/items/${id}`, { method: 'DELETE' })
}

export function adjustItem(id, delta, note) {
  return request(`/api/items/${id}/adjust`, {
    method: 'PATCH',
    body: JSON.stringify({ delta, note }),
  })
}
