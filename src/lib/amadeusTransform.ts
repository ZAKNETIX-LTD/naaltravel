import { airlines } from '../data/airlines'
import type {
  Airport,
  CabinClass,
  FareRules,
  FlightOffer,
  TripType,
} from '../types/flight'

type Dicts = {
  locations?: Record<string, { cityCode?: string; countryCode?: string }>
  carriers?: Record<string, string>
}

const EXTRA_AIRLINE_NAMES: Record<string, string> = {
  BA: 'British Airways',
  LH: 'Lufthansa',
  AF: 'Air France',
  KL: 'KLM',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  ET: 'Ethiopian Airlines',
  TK: 'Turkish Airlines',
  AT: 'Royal Air Maroc',
  MS: 'EgyptAir',
  KQ: 'Kenya Airways',
  WB: 'RwandAir',
  P4: 'Air Peace',
  W3: 'Arik Air',
}

export function airlineName(code: string, dictionaries?: Dicts) {
  return dictionaries?.carriers?.[code] || airlines.find((item) => item.code === code)?.name || EXTRA_AIRLINE_NAMES[code] || code
}

export function airlineLogo(code: string) {
  return `https://images.kiwi.com/airlines/64/${code}.png`
}

export function parseIsoDuration(iso?: string) {
  if (!iso) return { label: '0h 0m', minutes: 0 }
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/)
  const hours = Number(match?.[1] || 0)
  const minutes = Number(match?.[2] || 0)
  return { label: `${hours}h ${minutes}m`, minutes: hours * 60 + minutes }
}

export function parseDateTime(at?: string) {
  if (!at) return { date: '', time: '00:00' }
  const [date, timePart] = at.split('T')
  return { date: date || '', time: timePart?.slice(0, 5) || '00:00' }
}

function placeholderAirport(code: string, dictionaries?: Dicts): Airport {
  const loc = dictionaries?.locations?.[code]
  const city = loc?.cityCode || code
  return {
    code,
    name: city !== code ? `${city} (${code})` : code,
    city,
    country: loc?.countryCode || '',
    lat: 0,
    lng: 0,
  }
}

function mapCabin(cabin?: string): CabinClass {
  switch ((cabin || '').toUpperCase()) {
    case 'BUSINESS':
      return 'business'
    case 'FIRST':
      return 'first'
    case 'PREMIUM_ECONOMY':
      return 'premium'
    default:
      return 'economy'
  }
}

export function extractAmadeusFareRules(offer: Record<string, unknown>, included?: Record<string, unknown>): FareRules {
  const travelerPricing = (offer.travelerPricings as Array<{ fareDetailsBySegment?: Array<Record<string, unknown>> }>)?.[0]
  const fareDetails = travelerPricing?.fareDetailsBySegment || []
  let checkedBaggage: string | undefined
  let handBaggage: string | undefined
  const restrictions: string[] = []
  let refundable: boolean | undefined
  let changeable: boolean | undefined
  let cancellationPolicy: string | undefined
  let changePolicy: string | undefined
  let cancellationFee: number | undefined
  let changeFee: number | undefined
  let validity: string | undefined
  let fareBasis: string | undefined

  const pushText = (text?: string) => {
    const next = String(text || '').replace(/\s+/g, ' ').trim()
    if (next && !restrictions.includes(next)) restrictions.push(next)
  }

  const applyCondition = (note: Record<string, unknown> | null | undefined) => {
    if (!note || typeof note !== 'object') return
    const category = String(note.category || '').toUpperCase()
    const notApplicable = note.notApplicable === true
    const penaltyRaw = note.maxPenaltyAmount
    const penalty =
      penaltyRaw != null && penaltyRaw !== '' ? parseFloat(String(penaltyRaw)) : undefined
    const hasPenalty = penalty != null && !Number.isNaN(penalty)
    const descTexts: string[] = []
    const descriptions = note.descriptions
    if (Array.isArray(descriptions)) {
      descriptions.forEach((item) => {
        const row = item as { text?: string; descriptionType?: string }
        const text = row?.text || row?.descriptionType
        if (text) descTexts.push(String(text))
      })
    }
    if (note.circumstances) descTexts.push(String(note.circumstances))
    descTexts.forEach(pushText)
    const isRefund = category === 'REFUND' || category === 'CANCELLATION'
    const isChange =
      category === 'EXCHANGE' || category === 'REISSUE' || category === 'REBOOK' || category === 'REVALIDATION'
    if (isRefund) {
      if (notApplicable) {
        refundable = false
        cancellationPolicy = cancellationPolicy || 'Non-refundable'
      } else {
        refundable = refundable !== false
        if (hasPenalty) {
          cancellationFee = penalty
          cancellationPolicy = penalty === 0 ? 'Refundable without penalty' : `Refundable — penalty up to ${penalty}`
        } else {
          cancellationPolicy = cancellationPolicy || descTexts[0] || 'Refundable subject to airline conditions'
        }
      }
    }
    if (isChange) {
      if (notApplicable) {
        changeable = false
        changePolicy = changePolicy || 'Changes not permitted'
      } else {
        changeable = changeable !== false
        if (hasPenalty) {
          changeFee = penalty
          changePolicy = penalty === 0 ? 'Changes permitted without penalty' : `Changes permitted — penalty up to ${penalty}`
        } else {
          changePolicy = changePolicy || descTexts[0] || 'Changes subject to airline conditions'
        }
      }
    }
    if (!isRefund && !isChange) descTexts.forEach(pushText)
  }

  fareDetails.forEach((detail) => {
    if (detail.fareBasis && !fareBasis) fareBasis = String(detail.fareBasis)
    const checked = detail.includedCheckedBags as { quantity?: number; weight?: number; weightUnit?: string } | undefined
    if (checked) {
      const qty = checked.quantity ?? 1
      checkedBaggage = checked.weight ? `${qty} × ${checked.weight} ${checked.weightUnit || 'KG'}` : `${qty} checked bag(s)`
    }
    const cabin = detail.includedCabinBags as { quantity?: number; weight?: number; weightUnit?: string } | undefined
    if (cabin) {
      const qty = cabin.quantity ?? 1
      handBaggage = cabin.weight ? `${qty} × ${cabin.weight} ${cabin.weightUnit || 'KG'}` : `${qty} cabin bag(s)`
    }
    ;((detail.amenities as Array<{ description?: string; isChargeable?: boolean }>) || []).forEach((amenity) => {
      const desc = String(amenity.description || '')
      const upper = desc.toUpperCase()
      if (upper.includes('REFUND')) refundable = amenity.isChargeable === false
      if (upper.includes('CHANGE') || upper.includes('REBOOK')) changeable = amenity.isChargeable === false
      if (desc) pushText(desc)
    })
    if (detail.brandedFare) pushText(`Fare brand: ${detail.brandedFare}`)
  })

  const pricingOptions = offer.pricingOptions as { refundableFare?: boolean } | undefined
  if (pricingOptions?.refundableFare === true) refundable = true
  if (pricingOptions?.refundableFare === false) refundable = false

  const offerRules = (offer.fareRules as { rules?: Array<Record<string, unknown>> } | undefined)?.rules
  if (Array.isArray(offerRules)) offerRules.forEach(applyCondition)

  const detailed =
    included?.['detailed-fare-rules'] || included?.detailedFareRules
  if (detailed && typeof detailed === 'object') {
    Object.values(detailed as Record<string, unknown>).forEach((entry) => {
      const row = entry as { fareBasis?: string; name?: string; fareNotes?: unknown }
      if (!row) return
      if (row.fareBasis && !fareBasis) fareBasis = String(row.fareBasis)
      if (row.name) pushText(String(row.name))
      const notes = row.fareNotes
      if (Array.isArray(notes)) notes.forEach((note) => applyCondition(note as Record<string, unknown>))
      else if (notes && typeof notes === 'object') {
        const note = notes as Record<string, unknown>
        if (note.category || note.descriptions) applyCondition(note)
        else Object.values(note).forEach((item) => applyCondition(item as Record<string, unknown>))
      }
    })
  }

  return {
    refundable,
    changeable,
    cancellationFee,
    changeFee,
    cancellationPolicy,
    changePolicy,
    validity,
    fareBasis,
    baggage: checkedBaggage || handBaggage ? { checkedBaggage, handBaggage } : undefined,
    restrictions: restrictions.length ? restrictions : undefined,
  }
}

function durationMinutes(iso?: string, from?: string, to?: string) {
  const parsed = parseIsoDuration(iso)
  if (parsed.minutes) return parsed.minutes
  const start = Date.parse(from || '')
  const end = Date.parse(to || '')
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0
  return Math.max(0, Math.round((end - start) / 60000))
}

function buildFlightFromItinerary(
  offer: Record<string, unknown>,
  itinerary: { duration?: string; segments?: Array<Record<string, unknown>> },
  legIndex: number,
  origin: Airport,
  destination: Airport,
  dictionaries: Dicts | undefined,
  tripType: TripType,
): FlightOffer | null {
  const segmentsRaw = itinerary?.segments || []
  if (segmentsRaw.length === 0) return null
  const firstSeg = segmentsRaw[0] as {
    departure?: { iataCode?: string; at?: string }
    arrival?: { iataCode?: string; at?: string }
    carrierCode?: string
    number?: string
    duration?: string
    aircraft?: { code?: string }
    cabin?: string
  }
  const airlineCode =
    firstSeg?.carrierCode || ((offer.validatingAirlineCodes as string[] | undefined)?.[0] ?? 'XX')
  const segments = segmentsRaw.map((raw) => {
    const seg = raw as typeof firstSeg
    const fromCode = seg.departure?.iataCode || origin.code
    const toCode = seg.arrival?.iataCode || destination.code
    const departAt = seg.departure?.at || ''
    const arriveAt = seg.arrival?.at || ''
    const code = seg.carrierCode || airlineCode
    return {
      from: placeholderAirport(fromCode, dictionaries),
      to: placeholderAirport(toCode, dictionaries),
      departAt,
      arriveAt,
      durationMinutes: durationMinutes(seg.duration, departAt, arriveAt),
      flightNumber: `${code}${seg.number || ''}`,
      airlineCode: code,
      airlineName: airlineName(code, dictionaries),
      aircraft: seg.aircraft?.code,
      cabin: mapCabin(seg.cabin),
    }
  })

  const travelerPricing = (offer.travelerPricings as Array<{
    fareDetailsBySegment?: Array<{ cabin?: string; class?: string; availability?: string }>
  }>)?.[0]
  const fareDetails = travelerPricing?.fareDetailsBySegment?.[0]
  const priceNode = offer.price as { total?: string; base?: string; currency?: string } | undefined
  const priceTotal = parseFloat(priceNode?.total || '0')
  const baseFare = parseFloat(priceNode?.base || '0')
  const taxes = Math.max(0, priceTotal - baseFare)
  const isOutbound = legIndex === 0
  const fareRules = isOutbound ? extractAmadeusFareRules(offer) : undefined
  const first = segments[0]
  const last = segments[segments.length - 1]
  if (!first || !last) return null

  return {
    id: `amadeus-${offer.id}-leg${legIndex}`,
    airline: { code: airlineCode, name: airlineName(airlineCode, dictionaries) },
    cabin: mapCabin(fareDetails?.cabin),
    price: isOutbound ? priceTotal : 0,
    baseFare: isOutbound ? baseFare : 0,
    taxes: isOutbound ? taxes : 0,
    currency: priceNode?.currency || 'NGN',
    source: 'amadeus',
    sourceChannel: String(offer.source || 'GDS').toUpperCase() === 'NDC' ? 'NDC' : 'GDS',
    seatsLeft: fareDetails?.availability ? parseInt(String(fareDetails.availability), 10) || 9 : 9,
    stops: Math.max(0, segmentsRaw.length - 1),
    durationMinutes: durationMinutes(itinerary.duration, first.departAt, last.arriveAt),
    refundable: fareRules?.refundable === true,
    segments,
    raw: isOutbound ? offer : undefined,
    airlineLogo: airlineLogo(airlineCode),
    flightNumber: `${airlineCode}${firstSeg?.number || ''}`,
    amadeusOfferId: String(offer.id),
    offerLeg: isOutbound ? 'outbound' : tripType === 'multicity' ? 'leg' : 'return',
    legIndex,
    fareRules,
    classOfService: fareDetails?.class || 'Y',
  }
}

export function flightSignature(flight: FlightOffer) {
  if (flight.segments.length > 0) {
    return flight.segments
      .map((seg) => `${seg.flightNumber}-${seg.departAt}-${seg.arriveAt}`)
      .join('|')
  }
  return flight.id
}

export function dedupeFlights(flights: FlightOffer[]) {
  const best = new Map<string, FlightOffer>()
  for (const flight of flights) {
    const key = flightSignature(flight)
    const existing = best.get(key)
    if (!existing || flight.price < existing.price) best.set(key, flight)
  }
  return Array.from(best.values())
}

export function transformAmadeusResponse(
  response: { data?: Array<Record<string, unknown>>; dictionaries?: Dicts },
  origin: Airport,
  destination: Airport,
  tripType: TripType,
): FlightOffer[] {
  const offers = response?.data
  if (!Array.isArray(offers) || offers.length === 0) return []
  const dictionaries = response.dictionaries
  const flights: FlightOffer[] = []

  offers.forEach((offer) => {
    const itineraries = (offer.itineraries as Array<{ duration?: string; segments?: Array<Record<string, unknown>> }>) || []
    const emitAllLegs = tripType === 'roundtrip' || tripType === 'multicity'
    const legsToEmit = emitAllLegs ? itineraries : [itineraries[0]].filter(Boolean)
    legsToEmit.forEach((itinerary, legIndex) => {
      const flight = buildFlightFromItinerary(
        offer,
        itinerary,
        emitAllLegs ? legIndex : 0,
        origin,
        destination,
        dictionaries,
        tripType,
      )
      if (flight) flights.push(flight)
    })
  })

  if (tripType === 'oneway') {
    return dedupeFlights(flights).sort((a, b) => (a.stops !== b.stops ? a.stops - b.stops : a.price - b.price))
  }
  return flights.sort((a, b) => (a.stops !== b.stops ? a.stops - b.stops : a.price - b.price))
}

export function pairAmadeusRoundTrips(flights: FlightOffer[]) {
  const groups = new Map<string, { outbound?: FlightOffer; returnFlight?: FlightOffer }>()
  const standalone: { outbound: FlightOffer; returnFlight?: FlightOffer }[] = []

  for (const flight of flights) {
    if (flight.offerLeg === 'return' && flight.amadeusOfferId) {
      const group = groups.get(flight.amadeusOfferId) || {}
      group.returnFlight = flight
      groups.set(flight.amadeusOfferId, group)
      continue
    }
    if (flight.offerLeg === 'outbound' && flight.amadeusOfferId) {
      const group = groups.get(flight.amadeusOfferId) || {}
      group.outbound = flight
      groups.set(flight.amadeusOfferId, group)
      continue
    }
    standalone.push({ outbound: flight })
  }

  const paired = Array.from(groups.values())
    .filter((group) => group.outbound)
    .map((group) => ({ outbound: group.outbound!, returnFlight: group.returnFlight }))
  return [...paired, ...standalone]
}

export function pairAmadeusMultiCity(flights: FlightOffer[]) {
  const groups = new Map<string, FlightOffer[]>()
  const standalone: { outbound: FlightOffer; legs: FlightOffer[] }[] = []

  for (const flight of flights) {
    if (flight.amadeusOfferId) {
      const list = groups.get(flight.amadeusOfferId) || []
      list.push(flight)
      groups.set(flight.amadeusOfferId, list)
      continue
    }
    standalone.push({ outbound: flight, legs: [flight] })
  }

  const paired = Array.from(groups.values())
    .map((legs) => {
      const sorted = [...legs].sort((a, b) => (a.legIndex ?? 0) - (b.legIndex ?? 0))
      const outbound = sorted.find((item) => item.offerLeg === 'outbound') || sorted[0]
      return { outbound, legs: sorted }
    })
    .filter((group) => Boolean(group.outbound)) as { outbound: FlightOffer; legs: FlightOffer[] }[]

  return [...paired, ...standalone]
}

export function applyPricedOffer(
  flight: FlightOffer,
  pricedOffer: Record<string, unknown>,
  included?: Record<string, unknown>,
): FlightOffer {
  const priceNode = pricedOffer.price as { total?: string; base?: string; currency?: string } | undefined
  const total = parseFloat(priceNode?.total || '0')
  const base = parseFloat(priceNode?.base || '0')
  const fareRules = extractAmadeusFareRules(pricedOffer, included)
  return {
    ...flight,
    price: total,
    baseFare: base,
    taxes: Math.max(0, total - base),
    currency: priceNode?.currency || flight.currency,
    seatsLeft: Number(pricedOffer.numberOfBookableSeats ?? flight.seatsLeft),
    raw: pricedOffer,
    amadeusOfferId: String(pricedOffer.id || flight.amadeusOfferId || ''),
    source: 'amadeus',
    fareRules,
    refundable: fareRules.refundable === true,
  }
}
