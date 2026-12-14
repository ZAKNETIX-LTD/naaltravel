import type { FlightOffer } from '../types/flight'

export type FarePair = {
  outbound: FlightOffer
  returnFlight?: FlightOffer
  legs?: FlightOffer[]
}

export type FareGroup = {
  key: string
  lead: FarePair
  options: FarePair[]
}

function legsOf(pair: FarePair): FlightOffer[] {
  if (pair.legs?.length) return pair.legs
  return pair.returnFlight ? [pair.outbound, pair.returnFlight] : [pair.outbound]
}

export function itineraryKey(pair: FarePair) {
  return legsOf(pair)
    .map((flight) =>
      flight.segments.map((segment) => `${segment.flightNumber}-${segment.departAt}-${segment.arriveAt}`).join('|'),
    )
    .join('//')
}

export function pairKey(pair: FarePair) {
  return pair.outbound.amadeusOfferId || pair.outbound.id
}

export function fareGroupKey(pair: FarePair) {
  const price = Math.round(pair.outbound.price || 0)
  return `${pair.outbound.airline.code}:${price}:${pair.outbound.currency || 'NGN'}`
}

export function groupSameFares(pairs: FarePair[], compare: (a: FarePair, b: FarePair) => number): FareGroup[] {
  const buckets = new Map<string, FarePair[]>()
  for (const pair of pairs) {
    if (!pair.outbound?.segments?.length) continue
    const key = fareGroupKey(pair)
    const list = buckets.get(key) || []
    list.push(pair)
    buckets.set(key, list)
  }

  const groups: FareGroup[] = []
  for (const [key, list] of buckets) {
    const unique = new Map<string, FarePair>()
    for (const pair of list) {
      const signature = itineraryKey(pair)
      if (!unique.has(signature)) unique.set(signature, pair)
    }
    const options = Array.from(unique.values()).sort((a, b) => {
      const left = a.outbound.segments[0]?.departAt || ''
      const right = b.outbound.segments[0]?.departAt || ''
      return left.localeCompare(right) || compare(a, b)
    })
    const lead = [...options].sort(compare)[0] || options[0]
    if (!lead) continue
    groups.push({ key, lead, options })
  }

  return groups.sort((a, b) => compare(a.lead, b.lead))
}
