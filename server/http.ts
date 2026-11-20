import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  createFlightOrder,
  healthCheck,
  hotelOffers,
  hotelsByCity,
  isAmadeusBookingEnabled,
  nearbyDateFares,
  normalizeSearchPayload,
  priceFlightOffers,
  readAmadeusEnv,
  seatmapsForOffers,
  searchFlightOffers,
} from './amadeus.ts'
import { envWithAmadeusDefaults } from './defaults.ts'
import { amadeusUnreachableWarning, mockOffersFromSearch } from './fallback.ts'
import { searchPlaces } from './travelpayouts.ts'

type NodeReq = IncomingMessage & {
  originalUrl?: string
  body?: unknown
}

export type EnvMap = Record<string, string | undefined>

const BOOKING_PATHS = [
  '/api/amadeus/book',
  '/api/amadeus/hotels/book',
  '/api/amadeus/orders',
  '/v1/booking/flight-orders',
  '/v2/booking/hotel-orders',
]

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

function readBody(req: IncomingMessage) {
  return new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function parseJson(raw: string) {
  if (!raw.trim()) return {}
  return JSON.parse(raw) as Record<string, unknown>
}

async function readJson(req: NodeReq) {
  if (req.body != null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>
  }
  if (typeof req.body === 'string') return parseJson(req.body)
  return parseJson(await readBody(req))
}

function isBookingPath(pathname: string) {
  return BOOKING_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

function headerValue(req: IncomingMessage, name: string) {
  const value = req.headers[name]
  return Array.isArray(value) ? value[0] : value
}

const ALLOWED_ORIGINS = new Set([
  'https://naalltravels.com',
  'https://www.naalltravels.com',
  'https://naaltravel.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

function applyCors(req: IncomingMessage, res: ServerResponse) {
  const origin = headerValue(req, 'origin')
  // Reflect known frontends; otherwise * so Apache→Vercel search still works after deploy.
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Max-Age', '86400')
}

function requestPath(req: NodeReq, assumeApiRoot: boolean) {
  const forwarded =
    headerValue(req, 'x-forwarded-uri') ||
    headerValue(req, 'x-invoke-path') ||
    headerValue(req, 'x-vercel-original-path')
  let raw = forwarded || req.originalUrl || req.url || ''
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    try {
      const parsed = new URL(raw)
      raw = `${parsed.pathname}${parsed.search}`
    } catch {
      /* keep raw */
    }
  }
  if (raw.startsWith('/api') || !assumeApiRoot) return raw
  const path = raw.startsWith('/') ? raw : `/${raw}`
  return `/api${path}`
}

/**
 * `assumeApiRoot` is for serverless entries, where the function may receive a path stripped
 * of its `/api` prefix. As dev middleware it must stay off, otherwise every page request
 * (including `/`) is rewritten into an API route and answered with a 404 instead of the app.
 */
export function createHandler(getEnv: () => EnvMap, { assumeApiRoot = false }: { assumeApiRoot?: boolean } = {}) {
  return async (req: IncomingMessage, res: ServerResponse, next?: (err?: unknown) => void) => {
    const nodeReq = req as NodeReq
    const raw = requestPath(nodeReq, assumeApiRoot)
    if (!raw.startsWith('/api/')) {
      next?.()
      return
    }

    applyCors(req, res)
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.end()
      return
    }

    const url = new URL(raw, 'http://localhost')
    const pathname = url.pathname.replace(/\/$/, '') || '/'
    const config = readAmadeusEnv(envWithAmadeusDefaults(getEnv()))

    try {
      if (isBookingPath(pathname)) {
        if (!isAmadeusBookingEnabled(getEnv())) {
          send(res, 403, {
            error:
              'Booking APIs are disabled. Set AMADEUS_BOOKING_ENABLED=true to create airline PNRs.',
          })
          return
        }
        if (req.method === 'POST' && (pathname === '/api/amadeus/book' || pathname === '/v1/booking/flight-orders')) {
          if (!config) {
            send(res, 503, { error: 'Amadeus credentials are not configured on the server.' })
            return
          }
          const body = await readJson(nodeReq)
          const orderData =
            body.data && typeof body.data === 'object' && (body.data as { type?: string }).type === 'flight-order'
              ? (body.data as Record<string, unknown>)
              : body
          const result = await createFlightOrder(config, orderData)
          send(res, result.ok ? 200 : result.status >= 400 ? result.status : 502, result.json)
          return
        }
        send(res, 403, {
          error: 'This booking path is not enabled. Use POST /api/amadeus/book.',
        })
        return
      }

      if (req.method === 'GET' && (pathname === '/api/health' || pathname === '/api/amadeus/health')) {
        if (!config) {
          send(res, 503, { ok: false, error: 'Amadeus credentials are not configured on the server.' })
          return
        }
        send(res, 200, await healthCheck(config))
        return
      }

      if (req.method === 'GET' && pathname === '/api/airports') {
        const airports = await searchPlaces(url.searchParams.get('q') ?? '')
        send(res, 200, { airports })
        return
      }

      if (!config) {
        send(res, 503, { error: 'Amadeus credentials are not configured on the server.' })
        return
      }

      if (req.method === 'POST' && (pathname === '/api/flights/search' || pathname === '/api/amadeus/search')) {
        const payload = normalizeSearchPayload(await readJson(nodeReq))
        try {
          const result = await searchFlightOffers(config, payload)
          send(res, 200, result)
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Amadeus search failed'
          if (config.fallbackMock && /Could not reach Amadeus/i.test(message)) {
            send(res, 200, {
              offers: mockOffersFromSearch(payload),
              officeId: config.officeId,
              warning: amadeusUnreachableWarning,
            })
            return
          }
          throw error
        }
        return
      }

      if (req.method === 'POST' && pathname === '/api/amadeus/price') {
        const body = await readJson(nodeReq)
        const flightOffers =
          (body.flightOffers as unknown[]) ?? (body.flightOffer ? [body.flightOffer] : [])
        const include = Array.isArray(body.include)
          ? (body.include as string[])
          : typeof body.include === 'string'
            ? String(body.include).split(',').map((item) => item.trim()).filter(Boolean)
            : ['detailed-fare-rules']
        send(res, 200, await priceFlightOffers(config, flightOffers, include))
        return
      }

      if (req.method === 'POST' && pathname === '/api/amadeus/seatmaps') {
        const body = await readJson(nodeReq)
        const flightOffers = (body.flightOffers as unknown[]) ?? (body.data as unknown[]) ?? []
        send(res, 200, await seatmapsForOffers(config, flightOffers))
        return
      }

      if (req.method === 'GET' && pathname === '/api/amadeus/hotels/list') {
        send(res, 200, await hotelsByCity(config, url.searchParams.get('cityCode') ?? ''))
        return
      }

      if (
        req.method === 'POST' &&
        (pathname === '/api/amadeus/hotels/search' || pathname === '/api/amadeus/hotels/offers')
      ) {
        const body = (await readJson(nodeReq)) as {
          hotelIds?: string[]
          cityCode?: string
          checkInDate?: string
          checkOutDate?: string
          adults?: number
          currency?: string
        }
        if (!body.checkInDate || !body.checkOutDate) {
          send(res, 400, { error: 'checkInDate and checkOutDate are required.' })
          return
        }
        send(
          res,
          200,
          await hotelOffers(config, {
            hotelIds: body.hotelIds,
            cityCode: body.cityCode,
            checkInDate: body.checkInDate,
            checkOutDate: body.checkOutDate,
            adults: body.adults,
            currency: body.currency,
          }),
        )
        return
      }

      if (req.method === 'POST' && pathname === '/api/amadeus/nearby-dates') {
        const payload = normalizeSearchPayload(await readJson(nodeReq))
        send(res, 200, await nearbyDateFares(config, payload))
        return
      }

      send(res, 404, { error: 'Not found' })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Amadeus request failed'
      const cause =
        error instanceof Error && error.cause instanceof Error
          ? error.cause.message
          : error instanceof Error && typeof error.cause === 'object' && error.cause && 'message' in error.cause
            ? String((error.cause as { message?: string }).message)
            : ''
      send(res, 502, { error: cause ? `${message}: ${cause}` : message })
    }
  }
}
