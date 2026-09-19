import { useSessionStore } from '../store/sessionStore'

export const API_URL = 'https://server.naalltravels.com'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    search.set(key, String(value))
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useSessionStore.getState().token
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = (await response.json().catch(() => ({}))) as { msg?: string } & T
  if (!response.ok) {
    throw new ApiError(data.msg || 'Request failed', response.status)
  }
  return data
}
