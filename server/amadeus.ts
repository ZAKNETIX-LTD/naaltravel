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
}

export type AmadeusEnv = {
  clientId: string
  clientSecret: string
  hostname: 'test' | 'production'
  baseUrl: string
  officeId: string
  currency: string
  fallbackMock: boolean
}

const cabinMap: Record<Cabin, string> = {
  economy: 'ECONOMY',
  premium: 'PREMIUM_ECONOMY',
  business: 'BUSINESS',
  first: 'FIRST',
}

let cachedToken: { value: string; expiresAt: number } | null = null

function hostBase(config: AmadeusEnv) {
  if (config.baseUrl) return config.baseUrl.replace(/\/$/, '')
  return config.hostname === 'production' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com'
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

export function readAmadeusEnv(env: Record<string, string | undefined>): AmadeusEnv | null {
  const clientId = env.AMADEUS_CLIENT_ID?.trim()
  const clientSecret = env.AMADEUS_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return null
  return {
    clientId,
    clientSecret,
    hostname: env.AMADEUS_HOSTNAME === 'production' ? 'production' : 'test',
    baseUrl: env.AMADEUS_BASE_URL?.trim() ?? '',
    officeId: env.AMADEUS_OFFICE_ID?.trim() ?? '',
    currency: env.AMADEUS_CURRENCY?.trim() || 'NGN',
    fallbackMock: env.AMADEUS_FALLBACK_MOCK !== 'false',
  }
}

async function getToken(config: AmadeusEnv) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  })
  if (config.officeId) body.set('guest_office_id', config.officeId)
  const response = await fetch(`${hostBase(config)}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  }).catch((error: unknown) => {
    const cause = error instanceof Error ? error.message : 'network error'
    throw new Error(
      `Could not reach Amadeus (${cause}). Self-Service hosts were decommissioned on 17 Jul 2026. Set AMADEUS_BASE_URL to your Enterprise sandbox URL.`,
    )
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

function amadeusError(json: Record<string, unknown>, fallback: string) {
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
      associatedAdultId: adultIds[i % adultIds.length] ?? adultIds[0],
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

function mapOffers(json: Record<string, unknown>, cabin: Cabin): MappedOffer[] {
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
      cabin,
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
    }
  })
}

function searchBody(payload: SearchPayload, currency: string) {
  const originDestinations = originDestinationsFrom(payload)
  const ids = originDestinations.map((item) => item.id)
  return {
    currencyCode: currency,
    originDestinations,
    travelers: travelersFrom(payload.passengers),
    sources: ['GDS'],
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

export async function searchFlightOffers(config: AmadeusEnv, payload: SearchPayload) {
  const originDestinations = originDestinationsFrom(payload)
  if (originDestinations.length === 0) {
    throw new Error('Select departure, arrival and travel dates.')
  }

  const currencies = [config.currency, config.currency === 'EUR' ? 'USD' : 'EUR'].filter(
    (value, index, list) => list.indexOf(value) === index,
  )

  let lastError = 'No flight offers returned.'
  for (const currency of currencies) {
    const result = await amadeusFetch(config, '/v2/shopping/flight-offers', {
      method: 'POST',
      body: JSON.stringify(searchBody(payload, currency)),
    })
    if (result.ok) {
      const offers = mapOffers(result.json, payload.cabin)
      return { offers, currency: offers[0]?.currency ?? currency, officeId: config.officeId }
    }
    lastError = amadeusError(result.json, `Amadeus search failed (${result.status})`)
    if (!/currency/i.test(lastError)) break
  }
  throw new Error(lastError)
}
