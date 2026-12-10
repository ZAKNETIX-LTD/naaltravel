import type { IncomingMessage, ServerResponse } from 'node:http'

export const maxDuration = 60

const DESK_API_URL = (process.env.DESK_API_URL || 'https://server.naalltravels.com').replace(/\/$/, '')

function cors(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin
  const value = Array.isArray(origin) ? origin[0] : origin
  const allowed = new Set([
    'https://naalltravels.com',
    'https://www.naalltravels.com',
    'https://naaltravel.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ])
  res.setHeader('Access-Control-Allow-Origin', value && allowed.has(value) ? value : '*')
  if (value && allowed.has(value)) res.setHeader('Vary', 'Origin')
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Max-Age', '86400')
}

function queryFrom(req: IncomingMessage) {
  const raw = req.url || ''
  const index = raw.indexOf('?')
  return index >= 0 ? raw.slice(index) : ''
}

function readBody(req: IncomingMessage & { body?: unknown }) {
  if (req.body != null) {
    if (typeof req.body === 'string') return Promise.resolve(req.body)
    if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.toString('utf8'))
    return Promise.resolve(JSON.stringify(req.body))
  }
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

/**
 * Store builds still call https://naaltravel.vercel.app/api/...
 * Amadeus keys live on the desk backend, so Vercel forwards those requests there.
 */
export function createApiHandler(canonicalPath: string) {
  return async function handler(req: IncomingMessage, res: ServerResponse) {
    cors(req, res)
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    const method = (req.method || 'GET').toUpperCase()
    const target = `${DESK_API_URL}${canonicalPath}${queryFrom(req)}`

    try {
      const headers: Record<string, string> = { Accept: 'application/json' }
      let body: string | undefined
      if (method !== 'GET' && method !== 'HEAD') {
        headers['Content-Type'] = 'application/json'
        body = await readBody(req as IncomingMessage & { body?: unknown })
      }

      const upstream = await fetch(target, {
        method,
        headers,
        body: body && body.length ? body : undefined,
      })
      const text = await upstream.text()
      res.statusCode = upstream.status
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
      res.end(text)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Desk API unreachable'
      res.statusCode = 502
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: message }))
    }
  }
}

/** @deprecated use createApiHandler('/api/...') from each route file */
export default createApiHandler('/api/amadeus/search')
