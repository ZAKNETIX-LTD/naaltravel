import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHandler } from './http.ts'

const handle = createHandler(() => process.env, { assumeApiRoot: false })

export const maxDuration = 60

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

/**
 * Vercel may strip the path to "/" for file-based functions.
 * Each route file passes its canonical /api/... path.
 */
export function createApiHandler(canonicalPath: string) {
  return function handler(req: IncomingMessage, res: ServerResponse) {
    cors(req, res)
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    const nodeReq = req as IncomingMessage & { url?: string; originalUrl?: string }
    const search = (nodeReq.url || '').includes('?') ? (nodeReq.url || '').slice((nodeReq.url || '').indexOf('?')) : ''
    nodeReq.url = canonicalPath + search
    nodeReq.originalUrl = canonicalPath + search
    nodeReq.headers = {
      ...nodeReq.headers,
      'x-vercel-original-path': canonicalPath + search,
    }

    return handle(nodeReq, res, () => {
      cors(req, res)
      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'Not found', path: canonicalPath }))
    })
  }
}

/** @deprecated use createApiHandler('/api/...') from each route file */
export default createApiHandler('/api/amadeus/search')
