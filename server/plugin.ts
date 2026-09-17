import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { readAmadeusEnv, searchFlightOffers, type SearchPayload } from './amadeus.ts'
import { amadeusUnreachableWarning, mockOffersFromSearch } from './fallback.ts'
import { searchPlaces } from './travelpayouts.ts'

type NodeReq = IncomingMessage & { originalUrl?: string }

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

function createHandler(getEnv: () => Record<string, string | undefined>): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const nodeReq = req as NodeReq
    const raw = nodeReq.originalUrl ?? nodeReq.url ?? ''
    if (!raw.startsWith('/api/')) {
      next()
      return
    }

    const url = new URL(raw, 'http://localhost')
    const config = readAmadeusEnv(getEnv())

    try {
      if (req.method === 'GET' && url.pathname === '/api/health') {
        send(res, 200, {
          ok: Boolean(config),
          hostname: config?.hostname ?? null,
          baseUrl: config?.baseUrl || null,
          officeId: config?.officeId || null,
          fallbackMock: config?.fallbackMock ?? false,
        })
        return
      }

      if (req.method === 'GET' && url.pathname === '/api/airports') {
        const airports = await searchPlaces(url.searchParams.get('q') ?? '')
        send(res, 200, { airports })
        return
      }

      if (!config) {
        send(res, 503, { error: 'Amadeus credentials are not configured on the server.' })
        return
      }

      if (req.method === 'POST' && url.pathname === '/api/flights/search') {
        const payload = JSON.parse((await readBody(req)) || '{}') as SearchPayload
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
