import { addMinutes, parseISO } from 'date-fns'
import { airlines } from '../data/airlines'
import { airports } from '../data/airports'
import type { Airline, Airport, CabinClass, FlightOffer, FlightSearch } from '../types/flight'

const cabinFare: Record<CabinClass, number> = {
  economy: 1,
  premium: 1.55,
  business: 2.8,
  first: 4.1,
}

function hash(value: string) {
  let h = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function haversineKm(from: Airport, to: Airport) {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(to.lat - from.lat)
  const dLng = toRad(to.lng - from.lng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(a))
}

function pickHub(from: Airport, to: Airport, seed: number): Airport | null {
  const distance = haversineKm(from, to)
  if (distance < 1800) return null
  const hubs = ['DXB', 'IST', 'DOH', 'ADD', 'AMS', 'CDG']
    .map((code) => airports.find((airport) => airport.code === code))
    .filter((airport): airport is Airport => Boolean(airport))
    .filter((hub) => hub.code !== from.code && hub.code !== to.code)
  if (!hubs.length) return null
  return hubs[seed % hubs.length] ?? null
}

function carriersFor(from: Airport, to: Airport) {
  const regional = from.country === to.country || from.country === 'Nigeria' || to.country === 'Nigeria'
  const pool = regional
    ? airlines.filter((airline) => ['P4', 'QI', 'ET', 'KQ', 'AT', 'MS', 'QR', 'TK'].includes(airline.code))
    : airlines.filter((airline) => !['P4', 'QI'].includes(airline.code))
  return pool.length ? pool : airlines
}

function segment(
  airline: Airline,
  from: Airport,
  to: Airport,
  departAt: Date,
  index: number,
) {
  const km = haversineKm(from, to)
  const durationMinutes = Math.max(55, Math.round(km / 13.5) + 35 + (index % 3) * 8)
  const arriveAt = addMinutes(departAt, durationMinutes)
  const flightNumber = `${airline.code}${200 + ((index * 17 + from.code.charCodeAt(0)) % 700)}`
  return {
    from,
    to,
    departAt: departAt.toISOString(),
    arriveAt: arriveAt.toISOString(),
    durationMinutes,
    flightNumber,
  }
}

export function searchFlights(search: FlightSearch, direction: 'outbound' | 'inbound'): FlightOffer[] {
  const origin = direction === 'outbound' ? search.from : search.to
  const destination = direction === 'outbound' ? search.to : search.from
  const date = direction === 'outbound' ? search.departDate : search.returnDate
  if (!origin || !destination || !date) return []

  const km = haversineKm(origin, destination)
  const seed = hash(`${origin.code}${destination.code}${date}${search.cabin}${direction}`)
  const carriers = carriersFor(origin, destination)
  const departBase = parseISO(`${date}T06:00:00`)

  return Array.from({ length: 6 }, (_, index) => {
    const airline = carriers[(seed + index) % carriers.length]
    const departAt = addMinutes(departBase, 70 * index + (seed % 40))
    const hub = index % 3 === 2 ? pickHub(origin, destination, seed + index) : null
    const segments = hub
      ? [
          segment(airline, origin, hub, departAt, index),
          segment(airline, hub, destination, addMinutes(departAt, 180 + (index % 4) * 25), index + 11),
        ]
      : [segment(airline, origin, destination, departAt, index)]

    const layover = hub ? 70 + (index % 5) * 15 : 0
    const legs = hub
      ? [
          segments[0],
          {
            ...segments[1],
            departAt: addMinutes(parseISO(segments[0].arriveAt), layover).toISOString(),
            arriveAt: addMinutes(
              addMinutes(parseISO(segments[0].arriveAt), layover),
              segments[1].durationMinutes,
            ).toISOString(),
          },
        ]
      : segments
    const first = legs[0]
    const last = legs[legs.length - 1]
    const durationMinutes = Math.round(
      (parseISO(last.arriveAt).getTime() - parseISO(first.departAt).getTime()) / 60000,
    )
    const price = Math.round((km * 48 + 42000 + index * 18500) * cabinFare[search.cabin])

    return {
      id: `${direction}-${airline.code}-${origin.code}-${destination.code}-${date}-${index}`,
      airline,
      cabin: search.cabin,
      price,
      seatsLeft: 3 + ((seed + index) % 9),
      stops: hub ? 1 : 0,
      durationMinutes,
      refundable: (seed + index) % 3 !== 0,
      currency: 'NGN',
      source: 'mock',
      segments: legs,
    }
  })
}

export function searchRoute(from: Airport, to: Airport, date: string, search: FlightSearch) {
  return searchFlights(
    {
      ...search,
      from,
      to,
      departDate: date,
      returnDate: '',
      tripType: 'oneway',
    },
    'outbound',
  )
}
