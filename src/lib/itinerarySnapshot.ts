import type { FlightOffer } from '../types/flight'

export type ItineraryLegSnapshot = {
  direction: 'outbound' | 'return' | 'leg'
  from: string
  to: string
  fromCity?: string
  toCity?: string
  departAt: string
  arriveAt: string
  flightNumber: string
  airlineCode: string
  airlineName: string
  cabin: string
  baggage?: string
  durationMinutes?: number
  stops?: number
  aircraft?: string
}

function fromOffer(offer: FlightOffer, direction: ItineraryLegSnapshot['direction']): ItineraryLegSnapshot {
  const first = offer.segments[0]
  const last = offer.segments[offer.segments.length - 1]
  return {
    direction,
    from: first?.from.code || '',
    to: last?.to.code || '',
    fromCity: first?.from.city,
    toCity: last?.to.city,
    departAt: first?.departAt || '',
    arriveAt: last?.arriveAt || '',
    flightNumber: offer.flightNumber || first?.flightNumber || '',
    airlineCode: offer.airline.code,
    airlineName: offer.airline.name,
    cabin: offer.cabin,
    baggage: offer.fareRules?.baggage?.checkedBaggage || offer.fareRules?.baggage?.handBaggage || '',
    durationMinutes: offer.durationMinutes,
    stops: offer.stops,
    aircraft: first?.aircraft || '',
  }
}

export function buildItinerarySnapshot(opts: {
  outbound: FlightOffer
  inbound?: FlightOffer | null
  extraLegs?: FlightOffer[]
}): ItineraryLegSnapshot[] {
  const legs: ItineraryLegSnapshot[] = [fromOffer(opts.outbound, 'outbound')]
  if (opts.inbound) legs.push(fromOffer(opts.inbound, 'return'))
  ;(opts.extraLegs || []).forEach((leg, index) => {
    if (index === 0) return
    legs.push(fromOffer(leg, 'leg'))
  })
  return legs
}
