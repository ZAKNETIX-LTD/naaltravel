import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Connect, type Plugin } from 'vite'
import {
  healthCheck,
  hotelOffers,
  hotelsByCity,
  nearbyDateFares,
  priceFlightOffers,
  readAmadeusEnv,
  seatmapsForOffers,
  searchFlightOffers,
  type SearchPayload,
} from './amadeus.ts'
import { amadeusUnreachableWarning, mockOffersFromSearch } from './fallback.ts'
import { searchPlaces } from './travelpayouts.ts'

type NodeReq = IncomingMessage & { originalUrl?: string }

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

function isBookingPath(pathname: string) {
  return BOOKING_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

function createHandler(getEnv: () => Record<string, string | undefined>): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const nodeReq = req as NodeReq
    const raw = nodeReq.originalUrl ?? nodeReq.url ?? ''
    if (!raw.startsWith('/api/')) {
      next()
      return
    }

    const url = new URL(raw, 'http://localhost')
    const pathname = url.pathname.replace(/\/$/, '') || '/'
    const config = readAmadeusEnv(getEnv())

    try {
      if (isBookingPath(pathname)) {
        send(res, 403, {
          error: 'Booking APIs are disabled. This account can search and price only — no PNR, issuance, or hotel orders.',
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
        const payload = parseJson(await readBody(req)) as SearchPayload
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
        const body = parseJson(await readBody(req))
        const flightOffers = (body.flightOffers as unknown[]) ?? []
        send(res, 200, await priceFlightOffers(config, flightOffers))
        return
      }

      if (req.method === 'POST' && pathname === '/api/amadeus/seatmaps') {
        const body = parseJson(await readBody(req))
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
        const body = parseJson(await readBody(req)) as {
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
        const payload = parseJson(await readBody(req)) as SearchPayload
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

export function amadeusApiPlugin(): Plugin {
  let env: Record<string, string | undefined> = {}
  return {
    name: 'amadeus-api',
    configResolved(config) {
      env = { ...process.env, ...loadEnv(config.mode, config.envDir || process.cwd(), '') }
    },
    configureServer(server) {
      server.middlewares.use(createHandler(() => env))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createHandler(() => env))
    },
  }
}
