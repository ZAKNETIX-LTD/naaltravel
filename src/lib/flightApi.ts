import { transformAmadeusResponse } from './amadeusTransform'
import { cabinLabel } from './format'
import { mapTravelpayoutsPlaces, travelpayoutsPlacesUrl } from './places'
import type { Airport, FlightOffer, FlightSearch } from '../types/flight'

export type FlightSearchResponse = {
  offers: FlightOffer[]
  currency?: string
  officeId?: string
  warning?: string
}

export type NearbyDatePrice = {
  date: string
  returnDate?: string | null
  offset: number
  minPrice: number | null
  currency: string
  available: boolean
  selected: boolean
}

export type NearbyMatrixCell = {
  departureDate: string
  returnDate: string
  minPrice: number | null
  currency: string
  available: boolean
  selected: boolean
}

export type NearbyDatesResult = {
  mode: 'list' | 'matrix'
  dates: NearbyDatePrice[]
  departures?: string[]
  returns?: string[]
  cells?: NearbyMatrixCell[]
  selectedDeparture?: string
  selectedReturn?: string
  skipped?: boolean
}

/**
 * Amadeus/airport search runs on Vercel serverless (`/api/...`).
 * Apache hosts like naalltravels.com have no those functions — call Vercel instead.
 */
function searchApiUrl(path: string) {
  const configured = String(import.meta.env.VITE_SEARCH_API_URL || '').replace(/\/$/, '')
  if (configured) return `${configured}${path}`

  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'naalltravels.com' || host === 'www.naalltravels.com') {
      return `https://naaltravel.vercel.app${path}`
    }
  }
  return path
}

async function readError(response: Response) {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error || response.statusText
  } catch {
    return response.statusText
  }
}

function apiTripType(search: FlightSearch) {
  if (search.tripType === 'roundtrip') return 'round-trip'
  if (search.tripType === 'multicity') return 'multi-city'
  return 'one-way'
}

export function searchToApiPayload(search: FlightSearch, extras: { max?: number; rangeDays?: number } = {}) {
  return {
    origin: search.from?.code,
    destination: search.to?.code,
    departureDate: search.departDate,
    returnDate: search.tripType === 'roundtrip' ? search.returnDate || undefined : undefined,
    adults: search.passengers.adults,
    children: search.passengers.children,
    infants: search.passengers.infants,
    cabinClass: search.cabin,
    tripType: apiTripType(search),
    max: extras.max ?? 50,
    currencyCode: 'NGN',
    rangeDays: extras.rangeDays,
    multiCitySegments:
      search.tripType === 'multicity'
        ? (search.legs || []).map((leg) => ({
            origin: leg.from?.code,
            destination: leg.to?.code,
            date: leg.date,
          }))
        : undefined,
    from: search.from,
    to: search.to,
    departDate: search.departDate,
    cabin: search.cabin,
    passengers: search.passengers,
    flexibleDates: search.flexibleDates,
    legs: search.legs,
  }
}

type SearchJson = {
  data?: Array<Record<string, unknown>>
  dictionaries?: Record<string, unknown>
  offers?: FlightOffer[]
  currency?: string
  officeId?: string
  warning?: string
  errors?: Array<{ detail?: string; title?: string }>
}

async function postFlightSearch(search: FlightSearch, extras: { max?: number; rangeDays?: number } = {}) {
  const response = await fetch(searchApiUrl('/api/amadeus/search'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(searchToApiPayload(search, extras)),
  })
  if (!response.ok) throw new Error(await readError(response))
  const json = (await response.json()) as SearchJson
  if (json.errors?.length) {
    throw new Error(json.errors.map((item) => item.detail || item.title).filter(Boolean).join('; ') || 'Amadeus search failed.')
  }
  return json
}

function offersFromResponse(json: SearchJson, search: FlightSearch) {
  const origin = search.tripType === 'multicity' ? search.legs[0]?.from : search.from
  const destination = search.tripType === 'multicity' ? search.legs[0]?.to : search.to
  if (Array.isArray(json.data) && json.data.length > 0 && origin && destination) {
    const transformed = transformAmadeusResponse(
      { data: json.data, dictionaries: json.dictionaries as never },
      origin,
      destination,
      search.tripType,
    )
    if (transformed.length) return transformed
  }
  return json.offers ?? []
}

export async function fetchFlightOffers(search: FlightSearch): Promise<FlightSearchResponse> {
  const json = await postFlightSearch(search)
  let offers = offersFromResponse(json, search)
  let warning = json.warning
  let currency = json.currency
  let officeId = json.officeId

  if (offers.length === 0 && search.cabin !== 'economy') {
    const fallback = await postFlightSearch({ ...search, cabin: 'economy' })
    const economyOffers = offersFromResponse(fallback, { ...search, cabin: 'economy' })
    if (economyOffers.length) {
      offers = economyOffers
      currency = fallback.currency
      officeId = fallback.officeId
      warning = `No ${cabinLabel(search.cabin)} fares for this route. Showing Economy instead.`
    }
  }

  return {
    offers,
    currency: offers[0]?.currency ?? currency,
    officeId,
    warning,
  }
}

export type FlightPriceResponse = {
  offers: FlightOffer[]
  total?: number
  currency?: string
  officeId?: string
  pricedOffer?: Record<string, unknown>
  included?: Record<string, unknown>
  valid: boolean
  error?: string
}

export async function priceFlightOffers(flightOffers: unknown[]): Promise<FlightPriceResponse> {
  const response = await fetch(searchApiUrl('/api/amadeus/price'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      flightOffers,
      include: ['detailed-fare-rules'],
    }),
  })
  const json = (await response.json().catch(() => ({}))) as {
    error?: string
    errors?: Array<{ detail?: string; title?: string }>
    data?: { flightOffers?: Array<Record<string, unknown>> }
    included?: Record<string, unknown>
    offers?: FlightOffer[]
    total?: number
    currency?: string
    officeId?: string
  }
  if (!response.ok) {
    return { offers: [], valid: false, error: json.error || 'Unable to revalidate this fare.' }
  }
  if (json.errors?.length) {
    return {
      offers: [],
      valid: false,
      error: json.errors.map((item) => item.detail || item.title).filter(Boolean).join('; ') || 'This fare is no longer available.',
    }
  }
  const pricedOffer = json.data?.flightOffers?.[0]
  if (!pricedOffer && !(json.offers && json.offers.length)) {
    return { offers: [], valid: false, error: 'Unable to confirm this fare. Pick another flight.' }
  }
  return {
    offers: json.offers ?? [],
    total: json.total ?? Number((pricedOffer?.price as { total?: string } | undefined)?.total || 0),
    currency: json.currency ?? (pricedOffer?.price as { currency?: string } | undefined)?.currency,
    officeId: json.officeId,
    pricedOffer,
    included: json.included,
    valid: true,
  }
}

export async function fetchNearbyDatePrices(search: FlightSearch): Promise<NearbyDatesResult> {
  if (search.tripType === 'multicity') return { mode: 'list', dates: [], skipped: true }
  const response = await fetch(searchApiUrl('/api/amadeus/nearby-dates'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(searchToApiPayload(search, { max: 5, rangeDays: search.tripType === 'roundtrip' ? 2 : 3 })),
  })
  if (!response.ok) return { mode: 'list', dates: [] }
  const json = (await response.json()) as NearbyDatesResult
  if (json.skipped) return { mode: 'list', dates: [], skipped: true }
  if (json.mode === 'matrix') {
    return {
      mode: 'matrix',
      dates: [],
      departures: json.departures || [],
      returns: json.returns || [],
      cells: json.cells || [],
      selectedDeparture: json.selectedDeparture,
      selectedReturn: json.selectedReturn,
    }
  }
  return { mode: 'list', dates: Array.isArray(json.dates) ? json.dates : [] }
}

export function buildNearbyDatePlaceholders(
  search: FlightSearch,
  cheapest?: number | null,
  currency = 'NGN',
): NearbyDatesResult {
  if (search.tripType === 'multicity' || !search.departDate) return { mode: 'list', dates: [] }
  const pad = (n: number) => String(n).padStart(2, '0')
  const addDays = (iso: string, delta: number) => {
    const [y, m, d] = iso.split('-').map(Number)
    const dt = new Date(y, m - 1, d, 12, 0, 0, 0)
    dt.setDate(dt.getDate() + delta)
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
  }
  const today = new Date()
  const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  if (search.tripType === 'roundtrip' && search.returnDate) {
    const range = 2
    const departures: string[] = []
    const returns: string[] = []
    for (let offset = -range; offset <= range; offset += 1) {
      const dep = addDays(search.departDate, offset)
      const ret = addDays(search.returnDate, offset)
      if (dep >= todayIso) departures.push(dep)
      returns.push(ret)
    }
    const cells: NearbyMatrixCell[] = []
    for (const departureDate of departures) {
      for (const returnDate of returns) {
        const selected = departureDate === search.departDate && returnDate === search.returnDate
        cells.push({
          departureDate,
          returnDate,
          minPrice: selected && cheapest != null ? cheapest : null,
          currency,
          available: selected && cheapest != null && returnDate >= departureDate,
          selected,
        })
      }
    }
    return {
      mode: 'matrix',
      dates: [],
      departures,
      returns,
      cells,
      selectedDeparture: search.departDate,
      selectedReturn: search.returnDate,
    }
  }
  const dates: NearbyDatePrice[] = []
  for (let offset = -3; offset <= 3; offset += 1) {
    const date = addDays(search.departDate, offset)
    const selected = offset === 0
    dates.push({
      date,
      offset,
      minPrice: selected && cheapest != null ? cheapest : null,
      currency,
      available: selected && cheapest != null,
      selected,
    })
  }
  return { mode: 'list', dates }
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
  const response = await fetch(searchApiUrl(`/api/airports?q=${encodeURIComponent(q)}`))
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
    offerLeg: 'return',
    amadeusOfferId: offer.amadeusOfferId,
  }
}
