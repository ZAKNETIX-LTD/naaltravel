import { fareMultiplier } from './format'
import type { FlightOffer, FlightSearch } from '../types/flight'

export function offersTotal(search: FlightSearch, offers: Array<FlightOffer | null | undefined>) {
  const listed = offers.filter((offer): offer is FlightOffer => Boolean(offer))
  const base = listed.reduce((sum, offer) => sum + (offer.price ?? 0), 0)
  if (listed.some((offer) => offer.source === 'amadeus')) return Math.round(base)
  return Math.round(base * fareMultiplier(search.passengers))
}

export function tripTotal(
  search: FlightSearch,
  outbound: FlightOffer | null,
  inbound: FlightOffer | null,
) {
  return offersTotal(search, [outbound, inbound])
}

export function holdDeposit(total: number, percent = 25) {
  return Math.round(total * (percent / 100))
}
