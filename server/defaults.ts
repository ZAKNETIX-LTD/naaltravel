/** Server-only production Amadeus config. Not imported from src/. */
export const PRODUCTION_AMADEUS = {
  AMADEUS_CLIENT_ID: 'Al465swwul9WgjgAmUarpCyINrJqzku8',
  AMADEUS_CLIENT_SECRET: 'GiLQXr5LMdXXh133',
  AMADEUS_ENV: 'production',
  AMADEUS_BASE_URL: 'https://travel.api.amadeus.com',
  AMADEUS_OFFICE_ID: 'KANN82109',
  AMADEUS_WSAP: '1ASIUTCHHSLAQC',
  AMADEUS_FLIGHT_SOURCES: 'GDS,NDC',
  AMADEUS_CURRENCY: 'NGN',
  AMADEUS_FALLBACK_MOCK: 'false',
} as const

export const PRODUCTION_DESK_URL = 'https://server.naalltravels.com'

export function envWithAmadeusDefaults(overrides: Record<string, string | undefined> = {}) {
  const env: Record<string, string | undefined> = { ...PRODUCTION_AMADEUS }
  for (const [key, value] of Object.entries(overrides)) {
    if (value) env[key] = value
  }
  return env
}
