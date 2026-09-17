import type { SearchAirport } from './amadeus.ts'

type TravelpayoutsPlace = {
  id?: string
  type?: string
  code?: string
  name?: string
  country_code?: string
  country_name?: string
  city_code?: string
  city_name?: string
  main_airport_name?: string | null
  coordinates?: { lat?: number; lon?: number }
}

const PLACES_URL = 'https://autocomplete.travelpayouts.com/places2'

function mapPlace(place: TravelpayoutsPlace): SearchAirport | null {
  const code = place.code?.trim()
  if (!code) return null
  const kind = place.type === 'city' ? 'city' : 'airport'
  const city = kind === 'city' ? place.name || code : place.city_name || place.name || code
  const name =
    kind === 'city'
      ? place.main_airport_name || 'All airports'
      : place.name || place.city_name || code
  return {
    code,
    city,
    name,
    country: place.country_name || place.country_code || '',
    lat: Number(place.coordinates?.lat ?? 0),
    lng: Number(place.coordinates?.lon ?? 0),
    kind,
  }
}

export async function searchPlaces(term: string): Promise<SearchAirport[]> {
  const q = term.trim()
  if (q.length < 2) return []
  const params = new URLSearchParams()
  params.set('locale', 'en')
  params.append('types[]', 'airport')
  params.append('types[]', 'city')
  params.set('term', q)
  const response = await fetch(`${PLACES_URL}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`Travelpayouts places failed (${response.status})`)
  }
  const rows = (await response.json()) as TravelpayoutsPlace[]
  if (!Array.isArray(rows)) return []
  const seen = new Set<string>()
  const airports: SearchAirport[] = []
  for (const place of rows) {
    const mapped = mapPlace(place)
    if (!mapped) continue
    const key = `${mapped.kind ?? 'airport'}:${mapped.code}`
    if (seen.has(key)) continue
    seen.add(key)
    airports.push(mapped)
  }
  return airports
}
