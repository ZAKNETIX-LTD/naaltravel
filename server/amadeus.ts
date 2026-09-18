type Cabin = 'economy' | 'premium' | 'business' | 'first'
type TripType = 'oneway' | 'roundtrip' | 'multicity'

export type SearchAirport = {
  code: string
  city: string
  name: string
  country: string
  lat: number
  lng: number
  kind?: 'airport' | 'city'
}

export type SearchPayload = {
  tripType: TripType
  from: SearchAirport | null
  to: SearchAirport | null
  departDate: string
  returnDate: string
  cabin: Cabin
  passengers: { adults: number; children: number; infants: number }
  flexibleDates: boolean
  legs: Array<{ from: SearchAirport | null; to: SearchAirport | null; date: string }>
  direction?: 'outbound' | 'inbound'
  legIndex?: number
}

export type MappedSegment = {
  from: SearchAirport
  to: SearchAirport
  departAt: string
  arriveAt: string
  durationMinutes: number
  flightNumber: string
}

export type MappedOffer = {
  id: string
  airline: { code: string; name: string }
  cabin: Cabin
  price: number
  currency: string
  source: 'amadeus' | 'mock'
  seatsLeft: number
  stops: number
  durationMinutes: number
  refundable: boolean
  segments: MappedSegment[]
  returnSegments?: MappedSegment[]
  raw?: Record<string, unknown>
}

export type AmadeusEnv = {
  clientId: string
  clientSecret: string
  env: 'test' | 'production'
  baseUrl: string
  officeId: string
  wsap: string
  sources: string[]
  currency: string
  fallbackMock: boolean
}

const cabinMap: Record<Cabin, string> = {
  economy: 'ECONOMY',
  premium: 'PREMIUM_ECONOMY',
  business: 'BUSINESS',
  first: 'FIRST',
}

const cabinFromAmadeus: Record<string, Cabin> = {
  ECONOMY: 'economy',
  PREMIUM_ECONOMY: 'premium',
  BUSINESS: 'business',
  FIRST: 'first',
}

let cachedToken: { value: string; expiresAt: number; clientId: string } | null = null

export function hostBase(config: AmadeusEnv) {
  if (config.baseUrl) return config.baseUrl.replace(/\/$/, '')
  return config.env === 'production' ? 'https://travel.api.amadeus.com' : 'https://test.api.amadeus.com'
}

function placeholderAirport(code: string, city = code, country = ''): SearchAirport {
  return { code, city, name: code, country, lat: 0, lng: 0 }
}

function durationToMinutes(value?: string) {
  if (!value) return 0
  const match = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(value)
  if (!match) return 0
  return Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0) + Math.round(Number(match[3] ?? 0) / 60)
}

function minutesBetween(from: string, to: string) {
  const start = Date.parse(from)
  const end = Date.parse(to)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0
  return Math.max(0, Math.round((end - start) / 60000))
}

function parseSources(value?: string) {
  const sources = (value ?? 'GDS,NDC')
    .split(',')
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean)
  return sources.length > 0 ? sources : ['GDS', 'NDC']
}

export function readAmadeusEnv(env: Record<string, string | undefined>): AmadeusEnv | null {
  const clientId = env.AMADEUS_CLIENT_ID?.trim()
  const clientSecret = env.AMADEUS_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return null
  const mode = (env.AMADEUS_ENV || env.AMADEUS_HOSTNAME || 'production').toLowerCase()
  return {
    clientId,
    clientSecret,
    env: mode === 'test' ? 'test' : 'production',
    baseUrl: env.AMADEUS_BASE_URL?.trim() ?? '',
    officeId: env.AMADEUS_OFFICE_ID?.trim() ?? '',
    wsap: env.AMADEUS_WSAP?.trim() ?? '',
    sources: parseSources(env.AMADEUS_FLIGHT_SOURCES),
    currency: env.AMADEUS_CURRENCY?.trim() || 'NGN',
    fallbackMock: env.AMADEUS_FALLBACK_MOCK === 'true',
  }
}

export async function getToken(config: AmadeusEnv) {
  if (cachedToken && cachedToken.clientId === config.clientId && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.value
  }
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })
  const response = await fetch(`${hostBase(config)}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  }).catch((error: unknown) => {
    const cause = error instanceof Error ? error.message : 'network error'
    throw new Error(`Could not reach Amadeus (${cause}). Check AMADEUS_BASE_URL (${hostBase(config)}).`)
  })
  const json = (await response.json()) as {
    access_token?: string
    expires_in?: number
    error?: string
    error_description?: string
    title?: string
    detail?: string
  }
  if (!response.ok || !json.access_token) {
    throw new Error(json.error_description || json.detail || json.title || json.error || 'Amadeus authentication failed')
  }
  cachedToken = {
    value: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 1799) * 1000,
    clientId: config.clientId,
  }
  return cachedToken.value
}

async function amadeusFetch(config: AmadeusEnv, path: string, init: RequestInit = {}) {
  const token = await getToken(config)
  const response = await fetch(`${hostBase(config)}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>
  return { ok: response.ok, status: response.status, json }
}

export function amadeusError(json: Record<string, unknown>, fallback: string) {
  const errors = json.errors as Array<{ detail?: string; title?: string }> | undefined
  const first = errors?.[0]
  return first?.detail || first?.title || (typeof json.detail === 'string' ? json.detail : fallback)
}

function travelersFrom(passengers: SearchPayload['passengers']) {
  const travelers: Array<Record<string, string>> = []
  let nextId = 1
  const adultIds: string[] = []
  for (let i = 0; i < Math.max(1, passengers.adults); i += 1) {
    const id = String(nextId)
    nextId += 1
    adultIds.push(id)
    travelers.push({ id, travelerType: 'ADULT' })
  }
  for (let i = 0; i < passengers.children; i += 1) {
    travelers.push({ id: String(nextId), travelerType: 'CHILD' })
    nextId += 1
  }
  for (let i = 0; i < passengers.infants; i += 1) {
    travelers.push({
      id: String(nextId),
      travelerType: 'HELD_INFANT',
      associatedAdultId: adultIds[i % adultIds.length] ?? adultIds[0] ?? '1',
    })
    nextId += 1
  }
  return travelers
}

function originDestinationsFrom(payload: SearchPayload) {
  if (payload.tripType === 'multicity') {
    const index = payload.legIndex ?? 0
    const leg = payload.legs[index]
    if (!leg?.from || !leg.to || !leg.date) return []
    return [
      {
        id: '1',
        originLocationCode: leg.from.code,
        destinationLocationCode: leg.to.code,
        departureDateTimeRange: {
          date: leg.date,
          ...(payload.flexibleDates ? { dateWindow: 'I3D' } : {}),
        },
      },
    ]
  }

  const origin = payload.direction === 'inbound' ? payload.to : payload.from
  const destination = payload.direction === 'inbound' ? payload.from : payload.to
  const departDate = payload.direction === 'inbound' ? payload.returnDate : payload.departDate
  if (!origin || !destination || !departDate) return []

  const legs = [
    {
      id: '1',
      originLocationCode: origin.code,
      destinationLocationCode: destination.code,
      departureDateTimeRange: {
        date: departDate,
        ...(payload.flexibleDates ? { dateWindow: 'I3D' } : {}),
      },
    },
  ]

  if (payload.tripType === 'roundtrip' && payload.direction !== 'inbound' && payload.returnDate) {
    legs.push({
      id: '2',
      originLocationCode: destination.code,
      destinationLocationCode: origin.code,
      departureDateTimeRange: {
        date: payload.returnDate,
        ...(payload.flexibleDates ? { dateWindow: 'I3D' } : {}),
      },
    })
  }
  return legs
}

function mapAirport(
  code: string,
  dictionaries: Record<string, Record<string, { cityCode?: string; countryCode?: string }>>,
): SearchAirport {
  const location = dictionaries.locations?.[code]
  return placeholderAirport(code, location?.cityCode ?? code, location?.countryCode ?? '')
}

function mapItinerary(
  itinerary: {
    duration?: string
    segments?: Array<{
      departure?: { iataCode?: string; at?: string }
      arrival?: { iataCode?: string; at?: string }
      carrierCode?: string
      number?: string
      duration?: string
    }>
  },
  dictionaries: Record<string, Record<string, { cityCode?: string; countryCode?: string }>>,
): MappedSegment[] {
  return (itinerary.segments ?? []).map((segment) => {
    const fromCode = segment.departure?.iataCode ?? ''
    const toCode = segment.arrival?.iataCode ?? ''
    const departAt = segment.departure?.at ?? ''
    const arriveAt = segment.arrival?.at ?? ''
    return {
      from: mapAirport(fromCode, dictionaries),
      to: mapAirport(toCode, dictionaries),
      departAt,
      arriveAt,
      durationMinutes: durationToMinutes(segment.duration) || minutesBetween(departAt, arriveAt),
      flightNumber: `${segment.carrierCode ?? ''}${segment.number ?? ''}`,
    }
  })
}

function cabinOfOffer(offer: Record<string, unknown>, fallback: Cabin): Cabin {
  const pricing = offer.travelerPricings as Array<{
    fareDetailsBySegment?: Array<{ cabin?: string }>
  }> | undefined
  const cabin = pricing?.[0]?.fareDetailsBySegment?.[0]?.cabin
  return (cabin && cabinFromAmadeus[cabin]) || fallback
}

export function mapOffers(json: Record<string, unknown>, cabin: Cabin = 'economy'): MappedOffer[] {
  const data = (json.data as Array<Record<string, unknown>> | undefined) ?? []
  const dictionaries =
    (json.dictionaries as Record<string, Record<string, { cityCode?: string; countryCode?: string }>>) ?? {}
  const carriers = (dictionaries.carriers ?? {}) as Record<string, string>

  return data.map((offer, index) => {
    const itineraries =
      (offer.itineraries as Array<{
        duration?: string
        segments?: Array<{
          departure?: { iataCode?: string; at?: string }
          arrival?: { iataCode?: string; at?: string }
          carrierCode?: string
          number?: string
          duration?: string
        }>
      }>) ?? []
    const outbound = mapItinerary(itineraries[0] ?? {}, dictionaries)
    const inbound = itineraries[1] ? mapItinerary(itineraries[1], dictionaries) : undefined
    const priceNode = offer.price as { grandTotal?: string; total?: string; currency?: string } | undefined
    const validating = (offer.validatingAirlineCodes as string[] | undefined)?.[0]
    const firstCarrier = outbound[0]?.flightNumber.replace(/\d+/g, '') ?? validating ?? 'XX'
    const airlineCode = validating || firstCarrier
    const lastOut = outbound[outbound.length - 1]
    return {
      id: String(offer.id ?? `amadeus-${index}`),
      airline: {
        code: airlineCode,
        name: carriers[airlineCode] ?? airlineCode,
      },
      cabin: cabinOfOffer(offer, cabin),
      price: Number(priceNode?.grandTotal ?? priceNode?.total ?? 0),
      currency: priceNode?.currency ?? 'EUR',
      source: 'amadeus' as const,
      seatsLeft: Number(offer.numberOfBookableSeats ?? 0) || 1,
      stops: Math.max(0, outbound.length - 1),
      durationMinutes:
        durationToMinutes(itineraries[0]?.duration) ||
        (outbound[0] && lastOut ? minutesBetween(outbound[0].departAt, lastOut.arriveAt) : 0),
      refundable: Boolean((offer.pricingOptions as { refundableFare?: boolean } | undefined)?.refundableFare),
      segments: outbound,
      returnSegments: inbound && inbound.length > 0 ? inbound : undefined,
      raw: offer,
    }
  })
}

function searchBody(payload: SearchPayload, currency: string, sources: string[]) {
  const originDestinations = originDestinationsFrom(payload)
  const ids = originDestinations.map((item) => item.id)
  return {
    currencyCode: currency,
    originDestinations,
    travelers: travelersFrom(payload.passengers),
    sources,
    searchCriteria: {
      maxFlightOffers: 30,
      flightFilters: {
        cabinRestrictions: [
          {
            cabin: cabinMap[payload.cabin],
            coverage: 'MOST_SEGMENTS',
            originDestinationIds: ids,
          },
        ],
      },
    },
  }
}

function sourceAttempts(sources: string[]) {
  const primary = sources.length > 0 ? sources : ['GDS']
  const gdsOnly = primary.filter((item) => item !== 'NDC')
  const attempts = [primary]
  if (gdsOnly.length > 0 && gdsOnly.join(',') !== primary.join(',')) attempts.push(gdsOnly)
  return attempts
}

export async function searchFlightOffers(config: AmadeusEnv, payload: SearchPayload) {
  const originDestinations = originDestinationsFrom(payload)
  if (originDestinations.length === 0) {
    throw new Error('Select departure, arrival and travel dates.')
  }

  const currencies = [config.currency, config.currency === 'NGN' ? 'USD' : 'EUR'].filter(
    (value, index, list) => list.indexOf(value) === index,
  )

  let lastError = 'No flight offers returned.'
  for (const sources of sourceAttempts(config.sources)) {
    for (const currency of currencies) {
      const result = await amadeusFetch(config, '/v2/shopping/flight-offers', {
        method: 'POST',
        body: JSON.stringify(searchBody(payload, currency, sources)),
      })
      if (result.ok) {
        const offers = mapOffers(result.json, payload.cabin)
        return { offers, currency: offers[0]?.currency ?? currency, officeId: config.officeId, sources }
      }
      lastError = amadeusError(result.json, `Amadeus search failed (${result.status})`)
      if (!/currency|source|ndc/i.test(lastError)) break
    }
  }
  throw new Error(lastError)
}

export async function priceFlightOffers(config: AmadeusEnv, flightOffers: unknown[]) {
  const offers = flightOffers.filter((item) => item && typeof item === 'object')
  if (offers.length === 0) throw new Error('No flight offer to revalidate.')
  const result = await amadeusFetch(config, '/v1/shopping/flight-offers/pricing', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        type: 'flight-offers-pricing',
        flightOffers: offers,
      },
    }),
  })
  if (!result.ok) {
    throw new Error(amadeusError(result.json, `Amadeus pricing failed (${result.status})`))
  }
  const data = result.json.data as { flightOffers?: Array<Record<string, unknown>> } | undefined
  const priced = data?.flightOffers ?? []
  const mapped = mapOffers({ data: priced, dictionaries: result.json.dictionaries }, 'economy')
  const total = mapped.reduce((sum, offer) => sum + offer.price, 0)
  return {
    offers: mapped,
    total,
    currency: mapped[0]?.currency,
    officeId: config.officeId,
  }
}

export async function seatmapsForOffers(config: AmadeusEnv, flightOffers: unknown[]) {
  const offers = flightOffers.filter((item) => item && typeof item === 'object')
  if (offers.length === 0) throw new Error('No flight offer for seat maps.')
  const result = await amadeusFetch(config, '/v1/shopping/seatmaps', {
    method: 'POST',
    body: JSON.stringify({ data: offers }),
  })
  if (!result.ok) {
    throw new Error(amadeusError(result.json, `Amadeus seat maps failed (${result.status})`))
  }
  return result.json
}

export async function hotelsByCity(config: AmadeusEnv, cityCode: string) {
  const code = cityCode.trim().toUpperCase()
  if (!code) throw new Error('cityCode is required.')
  const params = new URLSearchParams({ cityCode: code })
  const result = await amadeusFetch(config, `/v1/reference-data/locations/hotels/by-city?${params}`)
  if (!result.ok) {
    throw new Error(amadeusError(result.json, `Amadeus hotel list failed (${result.status})`))
  }
  return result.json
}

export async function hotelOffers(
  config: AmadeusEnv,
  query: {
    hotelIds?: string[]
    cityCode?: string
    checkInDate: string
    checkOutDate: string
    adults?: number
    currency?: string
  },
) {
  let hotelIds = (query.hotelIds ?? []).map((id) => id.trim()).filter(Boolean)
  if (hotelIds.length === 0 && query.cityCode) {
    const list = await hotelsByCity(config, query.cityCode)
    const rows = (list.data as Array<{ hotelId?: string }> | undefined) ?? []
    hotelIds = rows.map((row) => row.hotelId).filter((id): id is string => Boolean(id)).slice(0, 20)
  }
  if (hotelIds.length === 0) throw new Error('No hotel ids to search.')
  const params = new URLSearchParams({
    hotelIds: hotelIds.join(','),
    checkInDate: query.checkInDate,
    checkOutDate: query.checkOutDate,
    adults: String(Math.max(1, query.adults ?? 1)),
    currency: query.currency || config.currency,
  })
  const result = await amadeusFetch(config, `/v3/shopping/hotel-offers?${params}`)
  if (!result.ok) {
    throw new Error(amadeusError(result.json, `Amadeus hotel offers failed (${result.status})`))
  }
  return result.json
}

function shiftIsoDate(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export async function nearbyDateFares(config: AmadeusEnv, payload: SearchPayload) {
  const center =
    payload.direction === 'inbound'
      ? payload.returnDate
      : payload.tripType === 'multicity'
        ? payload.legs[payload.legIndex ?? 0]?.date
        : payload.departDate
  if (!center) throw new Error('A travel date is required.')

  const dates = Array.from({ length: 7 }, (_, index) => shiftIsoDate(center, index - 3))
  const rows = await Promise.all(
    dates.map(async (date) => {
      const next: SearchPayload =
        payload.direction === 'inbound'
          ? { ...payload, returnDate: date, flexibleDates: false }
          : payload.tripType === 'multicity'
            ? {
                ...payload,
                flexibleDates: false,
                legs: payload.legs.map((leg, index) =>
                  index === (payload.legIndex ?? 0) ? { ...leg, date } : leg,
                ),
              }
            : { ...payload, departDate: date, flexibleDates: false }
      try {
        const result = await searchFlightOffers(config, next)
        const cheapest = [...result.offers].sort((a, b) => a.price - b.price)[0]
        return {
          date,
          price: cheapest?.price ?? null,
          currency: cheapest?.currency ?? result.currency,
        }
      } catch {
        return { date, price: null, currency: config.currency }
      }
    }),
  )
  return { dates: rows, officeId: config.officeId }
}

export async function healthCheck(config: AmadeusEnv) {
  await getToken(config)
  return {
    ok: true,
    env: config.env,
    baseUrl: hostBase(config),
    officeId: config.officeId || null,
    wsap: config.wsap || null,
    sources: config.sources,
    booking: false,
  }
}
