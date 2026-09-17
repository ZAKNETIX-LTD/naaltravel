import type { Airport } from '../types/flight'

type TravelpayoutsPlace = {
  type?: string
  code?: string
  name?: string
  country_code?: string
  country_name?: string
  city_name?: string
  main_airport_name?: string | null
  coordinates?: { lat?: number; lon?: number }
}

const PLACES_URL = 'https://autocomplete.travelpayouts.com/places2'

export function travelpayoutsPlacesUrl(term: string) {
  const params = new URLSearchParams()
  params.set('locale', 'en')
  params.append('types[]', 'airport')
  params.append('types[]', 'city')
  params.set('term', term)
  return `${PLACES_URL}?${params.toString()}`
}

export function mapTravelpayoutsPlaces(rows: unknown): Airport[] {
  if (!Array.isArray(rows)) return []
  const seen = new Set<string>()
  const airports: Airport[] = []
  for (const row of rows as TravelpayoutsPlace[]) {
    const code = row.code?.trim()
    if (!code) continue
    const kind = row.type === 'city' ? 'city' : 'airport'
    const key = `${kind}:${code}`
    if (seen.has(key)) continue
    seen.add(key)
    airports.push({
      code,
      city: kind === 'city' ? row.name || code : row.city_name || row.name || code,
      name: kind === 'city' ? row.main_airport_name || 'All airports' : row.name || row.city_name || code,
      country: row.country_name || row.country_code || '',
      lat: Number(row.coordinates?.lat ?? 0),
      lng: Number(row.coordinates?.lon ?? 0),
      kind,
    })
  }
  return airports
}
