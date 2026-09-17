import type { MappedOffer, SearchPayload } from './amadeus.ts'

export function mockOffersFromSearch(payload: SearchPayload): MappedOffer[] {
  const origin =
    payload.tripType === 'multicity'
      ? payload.legs[payload.legIndex ?? 0]?.from
      : payload.direction === 'inbound'
        ? payload.to
        : payload.from
  const destination =
    payload.tripType === 'multicity'
      ? payload.legs[payload.legIndex ?? 0]?.to
      : payload.direction === 'inbound'
        ? payload.from
        : payload.to
  const date =
    payload.tripType === 'multicity'
      ? payload.legs[payload.legIndex ?? 0]?.date
      : payload.direction === 'inbound'
        ? payload.returnDate
        : payload.departDate
  if (!origin || !destination || !date) return []

  const carriers = [
    { code: 'P4', name: 'Air Peace' },
    { code: 'ET', name: 'Ethiopian Airlines' },
    { code: 'QR', name: 'Qatar Airways' },
    { code: 'TK', name: 'Turkish Airlines' },
    { code: 'BA', name: 'British Airways' },
  ]

  return carriers.slice(0, 5).map((airline, index) => {
    const departHour = 6 + index * 2
    const durationMinutes = 95 + index * 40
    const departAt = `${date}T${String(departHour).padStart(2, '0')}:15:00`
    const arriveDate = new Date(`${departAt}Z`)
    arriveDate.setUTCMinutes(arriveDate.getUTCMinutes() + durationMinutes)
    const arriveAt = arriveDate.toISOString()
    return {
      id: `mock-${origin.code}-${destination.code}-${date}-${index}`,
      airline,
      cabin: payload.cabin,
      price: 185000 + index * 42000,
      currency: 'NGN',
      source: 'mock' as const,
      seatsLeft: 4 + index,
      stops: index === 2 ? 1 : 0,
      durationMinutes,
      refundable: index % 2 === 0,
      segments: [
        {
          from: origin,
          to: destination,
          departAt,
          arriveAt,
          durationMinutes,
          flightNumber: `${airline.code}${320 + index * 11}`,
        },
      ],
    }
  })
}

export const amadeusUnreachableWarning =
  'Amadeus Self-Service (test.api.amadeus.com) was decommissioned on 17 Jul 2026, so the test host no longer resolves. Your key, secret and office KANN82109 are stored on the server. Set AMADEUS_BASE_URL to the Enterprise sandbox URL from the Amadeus portal to search live. Sample fares are shown until then.'
