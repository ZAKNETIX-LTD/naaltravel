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
  max?: number
  currencyCode?: string
  rangeDays?: number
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

let cachedToken: { value: string; expiresAt: number; clientId: string; officeId: string } | null = null

export function hostBase(config: AmadeusEnv) {
  if (config.baseUrl) return config.baseUrl.replace(/\/$/, '')
  return config.env === 'production' ? 'https://travel.api.amadeus.com' : 'https://test.api.amadeus.com'
}

function placeholderAirport(code: string, city = code, country = ''): SearchAirport {
  return { code, city, name: code, country, lat: 0, lng: 0 }
}

function asAirport(value: unknown, fallbackCode = ''): SearchAirport | null {
  if (value && typeof value === 'object' && 'code' in value && (value as SearchAirport).code) {
    const airport = value as SearchAirport
    return {
      code: airport.code,
      city: airport.city || airport.code,
      name: airport.name || airport.code,
      country: airport.country || '',
      lat: Number(airport.lat || 0),
      lng: Number(airport.lng || 0),
      kind: airport.kind,
    }
  }
  const code = String(value || fallbackCode || '').trim().toUpperCase()
  return code ? placeholderAirport(code) : null
}

function tripTypeFrom(value: unknown): TripType {
  const raw = String(value || 'oneway').toLowerCase()
  if (raw === 'round-trip' || raw === 'roundtrip') return 'roundtrip'
  if (raw === 'multi-city' || raw === 'multicity') return 'multicity'
  return 'oneway'
}

function cabinFrom(value: unknown): Cabin {
  const raw = String(value || 'economy').toLowerCase().replace('premium_economy', 'premium').replace('premium economy', 'premium')
  if (raw === 'premium' || raw === 'business' || raw === 'first') return raw
  return 'economy'
}

export function normalizeSearchPayload(body: Record<string, unknown>): SearchPayload {
  const tripType = tripTypeFrom(body.tripType)
  const passengersRaw = (body.passengers as SearchPayload['passengers'] | undefined) || {
    adults: Number(body.adults || 1),
    children: Number(body.children || 0),
    infants: Number(body.infants || 0),
  }
  const originDestinations = (body.originDestinations as Array<Record<string, unknown>> | undefined) || []
  const multiCity: Array<Record<string, unknown>> =
    (body.multiCitySegments as Array<Record<string, unknown>> | undefined) ||
    originDestinations.map((item) => ({
      origin: item.originLocationCode || item.origin,
      destination: item.destinationLocationCode || item.destination,
      date: (item.departureDateTimeRange as { date?: string } | undefined)?.date || item.date,
    }))
  const legs =
    Array.isArray(body.legs) && body.legs.length
      ? (body.legs as SearchPayload['legs'])
      : multiCity.map((item) => ({
          from: asAirport(item.origin || item.from),
          to: asAirport(item.destination || item.to),
          date: String(item.date || item.departureDate || ''),
        }))
  return {
    tripType,
    from: asAirport(body.from) || asAirport(body.origin),
    to: asAirport(body.to) || asAirport(body.destination),
    departDate: String(body.departDate || body.departureDate || ''),
    returnDate: String(body.returnDate || ''),
    cabin: cabinFrom(body.cabin || body.cabinClass),
    passengers: {
      adults: Math.max(1, Number(passengersRaw.adults || 1)),
      children: Math.max(0, Number(passengersRaw.children || 0)),
      infants: Math.max(0, Number(passengersRaw.infants || 0)),
    },
    flexibleDates: Boolean(body.flexibleDates),
    legs,
    direction: body.direction === 'inbound' ? 'inbound' : 'outbound',
    legIndex: body.legIndex != null ? Number(body.legIndex) : undefined,
    max: body.max != null ? Number(body.max) : undefined,
    currencyCode: body.currencyCode ? String(body.currencyCode) : undefined,
    rangeDays: body.rangeDays != null ? Number(body.rangeDays) : undefined,
  }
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
  const officeKey = config.officeId || ''
  if (
    cachedToken &&
    cachedToken.clientId === config.clientId &&
    cachedToken.officeId === officeKey &&
    cachedToken.expiresAt > Date.now() + 60_000
  ) {
    return cachedToken.value
  }
  // Enterprise Travel API: bind the token to the ticketing office (same as Amadeus PDT proof).
  const params: Record<string, string> = {
    grant_type: 'client_credentials',
    client_id: config.clientId,
    client_secret: config.clientSecret,
  }
  if (config.officeId) params.guest_office_id = config.officeId
  const body = new URLSearchParams(params)
  const tokenHeaders: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  }
  if (config.officeId) tokenHeaders['Ama-Office-Id'] = config.officeId
  const response = await fetch(`${hostBase(config)}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: tokenHeaders,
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
    officeId: officeKey,
  }
  return cachedToken.value
}

async function amadeusFetch(config: AmadeusEnv, path: string, init: RequestInit = {}) {
  const token = await getToken(config)
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers as Record<string, string> | undefined),
  }
  // Required for Travel API / PDT so search+price+book run on KADN825NT (not a generic office).
  if (config.officeId) headers['Ama-Office-Id'] = config.officeId
  const response = await fetch(`${hostBase(config)}${path}`, {
    ...init,
    headers,
  })
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>
  return { ok: response.ok, status: response.status, json }
}

/** Drop UI-only fields before Flight Create Orders (keep Amadeus offer shape). */
export function sanitizeOfferForBooking(offer: Record<string, unknown>) {
  try {
    const copy = JSON.parse(JSON.stringify(offer)) as Record<string, unknown>
    delete copy.hamsylSource
    delete copy.uiId
    delete copy.raw
    if (copy.price && typeof copy.price === 'object') {
      const price = copy.price as Record<string, unknown>
      delete price.markupPercent
      delete price.markupAmount
    }
    return copy
  } catch {
    return offer
  }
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
    const legs = (payload.legs || []).filter((leg) => leg?.from && leg.to && leg.date)
    if (legs.length === 0) return []
    return legs.map((leg, index) => ({
      id: String(index + 1),
      originLocationCode: leg.from!.code,
      destinationLocationCode: leg.to!.code,
      departureDateTimeRange: {
        date: leg.date,
        ...(payload.flexibleDates ? { dateWindow: 'I3D' } : {}),
      },
    }))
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
      maxFlightOffers: Math.min(50, Math.max(1, payload.max || 50)),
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

  const currencies = [payload.currencyCode || config.currency, config.currency === 'NGN' ? 'USD' : 'EUR'].filter(
    (value, index, list) => value && list.indexOf(value) === index,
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
        return {
          data: result.json.data,
          dictionaries: result.json.dictionaries,
          offers,
          currency: offers[0]?.currency ?? currency,
          officeId: config.officeId,
          sources,
        }
      }
      lastError = amadeusError(result.json, `Amadeus search failed (${result.status})`)
      if (!/currency|source|ndc/i.test(lastError)) break
    }
  }
  throw new Error(lastError)
}

export async function priceFlightOffers(
  config: AmadeusEnv,
  flightOffers: unknown[],
  include: string[] = ['detailed-fare-rules'],
) {
  const offers = flightOffers.filter((item) => item && typeof item === 'object')
  if (offers.length === 0) throw new Error('No flight offer to revalidate.')
  const includeList = include.filter(Boolean)
  if (!includeList.includes('detailed-fare-rules')) includeList.push('detailed-fare-rules')
  const query = includeList.length ? `?include=${encodeURIComponent(includeList.join(','))}` : ''
  const result = await amadeusFetch(config, `/v1/shopping/flight-offers/pricing${query}`, {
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
    ...result.json,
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

/** Env gate — when false, booking endpoints stay blocked and checkout stays desk-only. */
export function isAmadeusBookingEnabled(env: Record<string, string | undefined> = process.env) {
  return String(env.AMADEUS_BOOKING_ENABLED || '').toLowerCase() === 'true'
}

export function isAmadeusAutoIssueEnabled(env: Record<string, string | undefined> = process.env) {
  const raw = env.AMADEUS_AUTO_ISSUE
  if (raw == null || raw === '') return true
  return String(raw).toLowerCase() !== 'false'
}

/**
 * POST /v1/booking/flight-orders
 * `orderData` should already include flightOffers + travelers (+ optional contacts/remarks).
 */
export async function createFlightOrder(config: AmadeusEnv, orderData: Record<string, unknown>) {
  const flightOffers = orderData.flightOffers as unknown[] | undefined
  const travelers = orderData.travelers as unknown[] | undefined
  if (!flightOffers?.length) throw new Error('flightOffers are required to create a booking')
  if (!travelers?.length) throw new Error('travelers are required to create a booking')

  const cleanedOffers = flightOffers.map((item) =>
    item && typeof item === 'object' ? sanitizeOfferForBooking(item as Record<string, unknown>) : item,
  )

  const result = await amadeusFetch(config, '/v1/booking/flight-orders', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        type: 'flight-order',
        ...orderData,
        flightOffers: cleanedOffers,
      },
    }),
  })
  return { ok: result.ok, status: result.status, json: result.json }
}

export async function getFlightOrder(config: AmadeusEnv, orderId: string) {
  const id = String(orderId || '').trim()
  if (!id) throw new Error('orderId is required')
  const result = await amadeusFetch(config, `/v1/booking/flight-orders/${encodeURIComponent(id)}`)
  return { ok: result.ok, status: result.status, json: result.json }
}

export async function cancelFlightOrder(config: AmadeusEnv, orderId: string) {
  const id = String(orderId || '').trim()
  if (!id) throw new Error('orderId is required')
  const token = await getToken(config)
  const response = await fetch(`${hostBase(config)}/v1/booking/flight-orders/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  })
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>
  return { ok: response.ok, status: response.status, json }
}

export async function setFlightOrderCommission(
  config: AmadeusEnv,
  orderId: string,
  options: { percentage?: string; amount?: string } = {},
) {
  const id = String(orderId || '').trim()
  if (!id) throw new Error('orderId is required')
  const percentage =
    options.percentage != null
      ? String(options.percentage)
      : String(process.env.AMADEUS_COMMISSION_PERCENT != null ? process.env.AMADEUS_COMMISSION_PERCENT : '0')
  const value: Record<string, string> = { commissionType: 'NEW' }
  if (options.amount != null && options.amount !== '') value.amount = String(options.amount)
  else value.percentage = percentage

  const result = await amadeusFetch(config, `/v1/booking/flight-orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Accept: 'application/vnd.amadeus+json' },
    body: JSON.stringify({
      data: {
        type: 'flight-order',
        id,
        commissions: [{ controls: ['MANUAL'], values: [value] }],
      },
    }),
  })
  return { ok: result.ok, status: result.status, json: result.json }
}

/** POST /v1/booking/flight-orders/{id}/issuance */
export async function issueFlightOrder(
  config: AmadeusEnv,
  orderId: string,
  formOfPayments?: Array<Record<string, unknown>>,
) {
  const id = String(orderId || '').trim()
  if (!id) throw new Error('orderId is required')
  try {
    await setFlightOrderCommission(config, id)
  } catch (err) {
    console.warn('[Amadeus] Commission PATCH before issuance:', err instanceof Error ? err.message : err)
  }
  const fops = formOfPayments?.length ? formOfPayments : [{ other: { method: 'CASH' } }]
  const result = await amadeusFetch(config, `/v1/booking/flight-orders/${encodeURIComponent(id)}/issuance`, {
    method: 'POST',
    body: JSON.stringify({ data: { formOfPayments: fops } }),
  })
  return { ok: result.ok, status: result.status, json: result.json }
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

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function addDaysIso(isoDate: string, delta: number) {
  const parts = String(isoDate || '').slice(0, 10).split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !n)) return null
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0)
  dt.setDate(dt.getDate() + delta)
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, worker: (item: T, index: number) => Promise<R>) {
  const results = new Array<R>(items.length)
  let next = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await worker(items[index], index)
    }
  })
  await Promise.all(runners)
  return results
}

function minOfferPrice(result: { offers?: Array<{ price: number; currency?: string }>; data?: unknown }) {
  const offers = result.offers ?? []
  let min: number | null = null
  let currency: string | undefined
  for (const offer of offers) {
    if (!Number.isFinite(offer.price)) continue
    if (min == null || offer.price < min) {
      min = offer.price
      currency = offer.currency
    }
  }
  return { minPrice: min, currency }
}

export async function nearbyDateFares(config: AmadeusEnv, payload: SearchPayload) {
  if (payload.tripType === 'multicity') {
    return { dates: [], skipped: true, reason: 'multi-city', mode: 'list' as const }
  }
  if (!payload.from || !payload.to || !payload.departDate) {
    throw new Error('origin, destination, and departureDate are required')
  }

  const selectedDep = payload.departDate.slice(0, 10)
  const selectedRet = payload.returnDate ? payload.returnDate.slice(0, 10) : null
  const isRoundTrip = payload.tripType === 'roundtrip' && Boolean(selectedRet)
  const defaultRange = isRoundTrip ? 2 : 3
  const range = Math.min(Math.max(payload.rangeDays || defaultRange, 1), isRoundTrip ? 3 : 7)
  const today = new Date()
  const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`
  const offsets: number[] = []
  for (let d = -range; d <= range; d += 1) offsets.push(d)

  const priceOneSearch = async (departureDate: string, returnDate?: string | null) => {
    try {
      const result = await searchFlightOffers(config, {
        ...payload,
        departDate: departureDate,
        returnDate: returnDate || '',
        flexibleDates: false,
        max: 5,
      })
      return minOfferPrice(result)
    } catch {
      return { minPrice: null as number | null, currency: payload.currencyCode || config.currency }
    }
  }

  if (isRoundTrip && selectedRet) {
    const departures = offsets.map((offset) => addDaysIso(selectedDep, offset)).filter((d): d is string => Boolean(d && d >= todayIso))
    const returns = offsets.map((offset) => addDaysIso(selectedRet, offset)).filter((d): d is string => Boolean(d))
    const jobs: Array<{ departureDate: string; returnDate: string; skip: boolean }> = []
    for (const departureDate of departures) {
      for (const returnDate of returns) {
        jobs.push({
          departureDate,
          returnDate,
          skip: returnDate < departureDate,
        })
      }
    }
    const cells = await mapWithConcurrency(jobs, 4, async (job) => {
      const selected = job.departureDate === selectedDep && job.returnDate === selectedRet
      if (job.skip) {
        return {
          departureDate: job.departureDate,
          returnDate: job.returnDate,
          minPrice: null as number | null,
          currency: payload.currencyCode || config.currency,
          available: false,
          selected,
        }
      }
      const priced = await priceOneSearch(job.departureDate, job.returnDate)
      return {
        departureDate: job.departureDate,
        returnDate: job.returnDate,
        minPrice: priced.minPrice,
        currency: priced.currency || payload.currencyCode || config.currency,
        available: priced.minPrice != null,
        selected,
      }
    })
    return {
      mode: 'matrix' as const,
      departures,
      returns,
      cells,
      selectedDeparture: selectedDep,
      selectedReturn: selectedRet,
      dates: [],
    }
  }

  const dateJobs = offsets.map((offset) => {
    const departureDate = addDaysIso(selectedDep, offset)
    return {
      offset,
      departureDate,
      skip: !departureDate || departureDate < todayIso,
    }
  })
  const dates = await mapWithConcurrency(dateJobs, 3, async (job) => {
    if (job.skip || !job.departureDate) {
      return {
        date: job.departureDate || selectedDep,
        offset: job.offset,
        minPrice: null as number | null,
        currency: payload.currencyCode || config.currency,
        available: false,
        selected: job.offset === 0,
      }
    }
    const priced = await priceOneSearch(job.departureDate, null)
    return {
      date: job.departureDate,
      offset: job.offset,
      minPrice: priced.minPrice,
      currency: priced.currency || payload.currencyCode || config.currency,
      available: priced.minPrice != null,
      selected: job.offset === 0,
    }
  })
  return { mode: 'list' as const, dates }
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
    booking: isAmadeusBookingEnabled(),
    autoIssue: isAmadeusBookingEnabled() && isAmadeusAutoIssueEnabled(),
  }
}
