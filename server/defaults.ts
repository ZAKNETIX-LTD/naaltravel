/** Desk API default for production web builds. Amadeus keys live only on the desk backend. */
export const PRODUCTION_DESK_URL = 'https://server.naalltravels.com'

/**
 * Kept for the local Vite Amadeus plugin compatibility.
 * Always empty — credentials must come from naal-backend env, not the frontend.
 */
export const PRODUCTION_AMADEUS = {
  AMADEUS_CLIENT_ID: '',
  AMADEUS_CLIENT_SECRET: '',
  AMADEUS_ENV: 'production',
  AMADEUS_BASE_URL: 'https://travel.api.amadeus.com',
  AMADEUS_OFFICE_ID: '',
  AMADEUS_WSAP: '',
  AMADEUS_FLIGHT_SOURCES: 'GDS,NDC',
  AMADEUS_CURRENCY: 'NGN',
  AMADEUS_FALLBACK_MOCK: 'false',
} as const

export function envWithAmadeusDefaults(overrides: Record<string, string | undefined> = {}) {
  const env: Record<string, string | undefined> = { ...PRODUCTION_AMADEUS }
  for (const [key, value] of Object.entries(overrides)) {
    if (value) env[key] = value
  }
  return env
}
