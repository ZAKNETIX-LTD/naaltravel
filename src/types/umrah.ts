import type { Airport, PassengerCount } from './flight'

export type UmrahNights = 7 | 10 | 14 | 21
export type UmrahRoom = 'quad' | 'triple' | 'double' | 'single'

export type UmrahSearch = {
  from: Airport
  nights: UmrahNights
  departDate: string
  room: UmrahRoom
  passengers: PassengerCount
}

export type UmrahPackage = {
  id: string
  name: string
  kind: string
  nights: UmrahNights
  makkahNights: number
  madinahNights: number
  stars: 3 | 4 | 5
  origins: string[]
  basePrice: number
  image: string
  includes: string[]
}
