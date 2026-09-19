import { format, parseISO } from 'date-fns'
import { brand } from './brand'
import type { CabinClass, PassengerCount } from '../types/flight'

export function formatMoney(amount: number, currency: string = brand.currency) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(isoDate: string) {
  if (!isoDate) return '—'
  try {
    const date = isoDate.length <= 10 ? parseISO(isoDate) : new Date(isoDate)
    if (Number.isNaN(date.getTime())) return '—'
    return format(date, 'EEE d MMM yyyy')
  } catch {
    return '—'
  }
}

export function formatWhen(value?: string | Date | null) {
  if (!value) return '—'
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return '—'
  return format(date, 'd MMM yyyy HH:mm')
}

export function formatShortDate(isoDate: string) {
  return format(parseISO(isoDate), 'd MMM')
}

export function formatDealDate(isoDate: string) {
  return format(parseISO(isoDate), 'MMM d, yyyy')
}

export function formatTime(isoDateTime: string) {
  return format(parseISO(isoDateTime), 'HH:mm')
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours}h ${mins.toString().padStart(2, '0')}m`
}

export function cabinLabel(cabin: CabinClass) {
  const labels: Record<CabinClass, string> = {
    economy: 'Economy',
    premium: 'Premium Economy',
    business: 'Business',
    first: 'First',
  }
  return labels[cabin]
}

export function passengerSummary(passengers: PassengerCount) {
  const parts: string[] = []
  if (passengers.adults) parts.push(`${passengers.adults} adult${passengers.adults > 1 ? 's' : ''}`)
  if (passengers.children) parts.push(`${passengers.children} child${passengers.children > 1 ? 'ren' : ''}`)
  if (passengers.infants) parts.push(`${passengers.infants} infant${passengers.infants > 1 ? 's' : ''}`)
  return parts.join(', ')
}

export function passengerTotal(passengers: PassengerCount) {
  return passengers.adults + passengers.children + passengers.infants
}

export function fareMultiplier(passengers: PassengerCount) {
  return passengers.adults + passengers.children * 0.75 + passengers.infants * 0.1
}

export function bookingReference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = 'NL'
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return code
}
