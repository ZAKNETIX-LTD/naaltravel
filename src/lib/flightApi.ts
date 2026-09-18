import type { Airport, FlightOffer, FlightSearch } from '../types/flight'
import { mapTravelpayoutsPlaces, travelpayoutsPlacesUrl } from './places'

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

export type FlightPriceResponse = {
  offers: FlightOffer[]
  total?: number
  currency?: string
  officeId?: string
}

export async function priceFlightOffers(flightOffers: unknown[]): Promise<FlightPriceResponse> {
  const response = await fetch('/api/amadeus/price', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ flightOffers }),
  })
  if (!response.ok) throw new Error(await readError(response))
  return (await response.json()) as FlightPriceResponse
}

export async function fetchAirports(query: string): Promise<Airport[]> {
  const q = query.trim()
  if (q.length < 2) return []
  try {
    const response = await fetch(travelpayoutsPlacesUrl(q))
    if (response.ok) return mapTravelpayoutsPlaces(await response.json())
  } catch {
    // Browser blocked or offline — try the local proxy next.
  }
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
    raw: undefined,
    segments: offer.returnSegments,
    returnSegments: undefined,
    price: 0,
    stops: Math.max(0, offer.returnSegments.length - 1),
    durationMinutes,
  }
}
