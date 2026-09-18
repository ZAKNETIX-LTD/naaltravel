export type CabinClass = 'economy' | 'premium' | 'business' | 'first'
export type TripType = 'oneway' | 'roundtrip' | 'multicity'
export type PassengerType = 'adult' | 'child' | 'infant'
export type Gender = 'female' | 'male'

export type Airport = {
  code: string
  city: string
  name: string
  country: string
  lat: number
  lng: number
  kind?: 'airport' | 'city'
}

export type Airline = {
  code: string
  name: string
}

export type FlightSegment = {
  from: Airport
  to: Airport
  departAt: string
  arriveAt: string
  durationMinutes: number
  flightNumber: string
}

export type FlightOffer = {
  id: string
  airline: Airline
  cabin: CabinClass
  price: number
  currency?: string
  source?: 'amadeus' | 'mock'
  seatsLeft: number
  stops: number
  durationMinutes: number
  refundable: boolean
  segments: FlightSegment[]
  returnSegments?: FlightSegment[]
  raw?: Record<string, unknown>
}

export type MultiCityLeg = {
  from: Airport | null
  to: Airport | null
  date: string
}

export type PassengerCount = {
  adults: number
  children: number
  infants: number
}

export type FlightSearch = {
  tripType: TripType
  from: Airport | null
  to: Airport | null
  departDate: string
  returnDate: string
  cabin: CabinClass
  passengers: PassengerCount
  flexibleDates: boolean
  legs: MultiCityLeg[]
}

export type PassengerDetails = {
  type: PassengerType
  firstName: string
  lastName: string
  gender: Gender
  dateOfBirth: string
}

export type BookingRecord = {
  reference: string
  createdAt: string
  search: FlightSearch
  outbound: FlightOffer
  inbound: FlightOffer | null
  extraLegs?: FlightOffer[]
  holdAndFly?: boolean
  contactEmail: string
  contactPhone: string
  passengers: PassengerDetails[]
  total: number
  currency?: string
}
