const NG_AIRPORT_CODES = new Set([
  'LOS', 'ABV', 'KAN', 'PHC', 'ENU', 'QOW', 'BNI', 'IBA', 'MDI', 'SKO',
  'AKR', 'YOL', 'CBQ', 'QRW', 'MIU', 'ILR', 'ABB', 'GMO', 'MXJ', 'PHG',
])

function isNigeriaCountry(code?: string | null) {
  const value = String(code || '').toUpperCase()
  return !value || value === 'NG' || value === 'NGA' || value === 'NIGERIA'
}

function isIntlAirport(code?: string | null) {
  const upper = String(code || '').toUpperCase()
  return Boolean(upper) && !NG_AIRPORT_CODES.has(upper)
}

type AirportLike = { code?: string; country?: string }

function airportsFromOffer(offer: {
  segments?: Array<{ from?: AirportLike; to?: AirportLike }>
  returnSegments?: Array<{ from?: AirportLike; to?: AirportLike }>
}) {
  const rows: AirportLike[] = []
  for (const segment of [...(offer.segments || []), ...(offer.returnSegments || [])]) {
    if (segment.from) rows.push(segment.from)
    if (segment.to) rows.push(segment.to)
  }
  return rows
}

export function requiresPassportForTrip(
  outbound?: { segments?: Array<{ from?: AirportLike; to?: AirportLike }>; returnSegments?: Array<{ from?: AirportLike; to?: AirportLike }> } | null,
  inbound?: { segments?: Array<{ from?: AirportLike; to?: AirportLike }> } | null,
  extra: Array<{ segments?: Array<{ from?: AirportLike; to?: AirportLike }> } | null | undefined> = [],
) {
  const airports = [
    ...airportsFromOffer(outbound || {}),
    ...airportsFromOffer(inbound || {}),
    ...extra.flatMap((item) => airportsFromOffer(item || {})),
  ]
  for (const airport of airports) {
    if (!isNigeriaCountry(airport.country) || isIntlAirport(airport.code)) return true
  }
  return airports.length === 0 ? true : false
}

export const LOCAL_ID_TYPES = [
  { value: 'nin', label: 'NIN (National Identification Number)' },
  { value: 'drivers_license', label: "Driver's licence" },
  { value: 'voters_card', label: "Voter's card" },
  { value: 'national_id', label: 'National ID card' },
  { value: 'other', label: 'Other local ID' },
] as const
