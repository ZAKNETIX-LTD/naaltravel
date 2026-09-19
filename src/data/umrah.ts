import { airportByCode } from './airports'
import type { UmrahNights, UmrahPackage, UmrahRoom, UmrahSearch } from '../types/umrah'

export const umrahOrigins = ['LOS', 'ABV', 'KAN', 'PHC'] as const

export const umrahNights: { id: UmrahNights; title: string; hint: string }[] = [
  { id: 7, title: '7 nights', hint: 'Short Umrah' },
  { id: 10, title: '10 nights', hint: 'Most booked' },
  { id: 14, title: '14 nights', hint: 'Two weeks' },
  { id: 21, title: '21 nights', hint: 'Extended stay' },
]

export const umrahRooms: { id: UmrahRoom; title: string; hint: string }[] = [
  { id: 'quad', title: 'Quad', hint: '4 sharing' },
  { id: 'triple', title: 'Triple', hint: '3 sharing' },
  { id: 'double', title: 'Double', hint: '2 sharing' },
  { id: 'single', title: 'Single', hint: 'Private room' },
]

const roomFactor: Record<UmrahRoom, number> = {
  quad: 1,
  triple: 1.22,
  double: 1.55,
  single: 2.15,
}

export const umrahPackages: UmrahPackage[] = [
  {
    id: 'haram-walk-7',
    name: 'Haram walk',
    kind: 'Makkah and Madinah, walking distance in Makkah',
    nights: 7,
    makkahNights: 4,
    madinahNights: 3,
    stars: 3,
    origins: [...umrahOrigins],
    basePrice: 2480000,
    image: '/images/destinations/makkah.jpg',
    includes: ['Return flights', 'Umrah visa help', 'Hotel near Haram', 'Jeddah / Madinah transfers'],
  },
  {
    id: 'near-haram-10',
    name: 'Near Haram',
    kind: 'A quieter 10-night desk pick',
    nights: 10,
    makkahNights: 6,
    madinahNights: 4,
    stars: 4,
    origins: [...umrahOrigins],
    basePrice: 3285000,
    image: '/images/destinations/makkah.jpg',
    includes: ['Return flights', 'Umrah visa help', '4-star Makkah & Madinah', 'Ziyarah in both cities'],
  },
  {
    id: 'gold-haram-14',
    name: 'Gold Haram',
    kind: 'Two weeks, closer to the Haramain',
    nights: 14,
    makkahNights: 8,
    madinahNights: 6,
    stars: 5,
    origins: [...umrahOrigins],
    basePrice: 4890000,
    image: '/images/destinations/madinah.jpg',
    includes: ['Return flights', 'Umrah visa help', '5-star hotels', 'Private transfers'],
  },
  {
    id: 'extended-21',
    name: 'Extended stay',
    kind: 'Three weeks between the two cities',
    nights: 21,
    makkahNights: 12,
    madinahNights: 9,
    stars: 4,
    origins: [...umrahOrigins],
    basePrice: 5620000,
    image: '/images/destinations/madinah.jpg',
    includes: ['Return flights', 'Umrah visa help', '4-star hotels', 'Ground transfers'],
  },
]

export function umrahOriginOptions() {
  return umrahOrigins.map((code) => {
    const airport = airportByCode(code)!
    return {
      id: code,
      title: `${airport.city} (${airport.code})`,
      hint: airport.name,
      airport,
    }
  })
}

export function packagePrice(pack: UmrahPackage, room: UmrahRoom) {
  return Math.round(pack.basePrice * roomFactor[room])
}

export function filterUmrahPackages(search: UmrahSearch, packs: UmrahPackage[] = umrahPackages) {
  const matched = packs.filter(
    (pack) => pack.nights === search.nights && pack.origins.includes(search.from.code),
  )
  return matched.length ? matched : packs.filter((pack) => pack.origins.includes(search.from.code))
}
