import type { Airport, FlightOffer, FlightSearch } from '../types/flight'

export type FlightSearchResponse = {
  offers: FlightOffer[]
  currency?: string
  officeId?: string
  warning?: string
}

async function readError(response: Response) {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error || response.statusText
  } catch {
    return response.statusText
  }
}

export async function fetchFlightOffers(
  search: FlightSearch,
  extras: { direction?: 'outbound' | 'inbound'; legIndex?: number } = {},
): Promise<FlightSearchResponse> {
  const response = await fetch('/api/flights/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...search,
      direction: extras.direction,
      legIndex: extras.legIndex,
    }),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as FlightSearchResponse
}

export async function fetchAirports(query: string): Promise<Airport[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const response = await fetch(`/api/airports?q=${encodeURIComponent(q)}`)
  if (!response.ok) throw new Error(await readError(response))
  const body = (await response.json()) as { airports?: Airport[] }
  return body.airports ?? []
}

export function inboundFromOffer(offer: FlightOffer): FlightOffer | null {
  if (!offer.returnSegments?.length) return null
  const first = offer.returnSegments[0]
  const last = offer.returnSegments[offer.returnSegments.length - 1]
  const durationMinutes =
    first && last
      ? Math.max(0, Math.round((Date.parse(last.arriveAt) - Date.parse(first.departAt)) / 60000))
      : offer.durationMinutes
  return {
    ...offer,
    id: `${offer.id}-return`,
    segments: offer.returnSegments,
    returnSegments: undefined,
    price: 0,
    stops: Math.max(0, offer.returnSegments.length - 1),
    durationMinutes,
  }
}
