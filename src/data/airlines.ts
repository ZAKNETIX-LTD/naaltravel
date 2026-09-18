import type { Airline } from '../types/flight'

export function airlineByCode(code: string) {
  return airlines.find((airline) => airline.code === code)
}

export const airlines: Airline[] = [
  { code: 'P4', name: 'Air Peace' },
  { code: 'QI', name: 'Ibom Air' },
  { code: 'W2', name: 'FlexFlight' },
  { code: 'ET', name: 'Ethiopian Airlines' },
  { code: 'KQ', name: 'Kenya Airways' },
  { code: 'AT', name: 'Royal Air Maroc' },
  { code: 'MS', name: 'EgyptAir' },
  { code: 'QR', name: 'Qatar Airways' },
  { code: 'EK', name: 'Emirates' },
  { code: 'TK', name: 'Turkish Airlines' },
  { code: 'BA', name: 'British Airways' },
  { code: 'VS', name: 'Virgin Atlantic' },
  { code: 'AF', name: 'Air France' },
  { code: 'KL', name: 'KLM' },
  { code: 'LH', name: 'Lufthansa' },
  { code: 'UA', name: 'United Airlines' },
]
