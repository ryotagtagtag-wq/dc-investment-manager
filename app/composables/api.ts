const API_BASE = ''

async function getCsrfToken(): Promise<string | null> {
  const match = document.cookie.match(/(^|; )dcim_csrf=([^;]+)/)
  return match ? match[2]! : null
}

export async function apiRequest(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  }

  if (options.headers) {
    for (const [key, value] of Object.entries(options.headers)) {
      headers[key] = String(value)
    }
  }

  if (options.method && !['GET', 'HEAD'].includes(options.method.toUpperCase())) {
    const csrfToken = await getCsrfToken()
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  })

  if (response.status === 401) {
    window.location.href = '/login'
  }

  return response
}

export async function apiGet(path: string): Promise<unknown> {
  const response = await apiRequest(path, { method: 'GET' })
  return response.json()
}

export async function apiPost(path: string, body: unknown): Promise<unknown> {
  const response = await apiRequest(path, {
    method: 'POST',
    body: JSON.stringify(body)
  })
  return response.json()
}

export async function apiPut(path: string, body: unknown): Promise<unknown> {
  const response = await apiRequest(path, {
    method: 'PUT',
    body: JSON.stringify(body)
  })
  return response.json()
}

export async function apiDelete(path: string): Promise<unknown> {
  const response = await apiRequest(path, { method: 'DELETE' })
  return response.json()
}
