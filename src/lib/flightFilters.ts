export type StopFilter = 'any' | 'nonstop' | 'one' | 'twoplus'
export type SortKey = 'cheapest' | 'fastest' | 'recommended'
export type TimeBucket = 'morning' | 'afternoon' | 'evening' | 'night'

export function hourFromIso(iso: string) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? 0 : date.getHours()
}

export function timeBucket(iso: string): TimeBucket {
  const hour = hourFromIso(iso)
  if (hour >= 6 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  if (hour >= 18) return 'evening'
  return 'night'
}

export const TIME_BUCKETS: { id: TimeBucket; label: string; hours: string }[] = [
  { id: 'morning', label: 'Morning', hours: '06–12' },
  { id: 'afternoon', label: 'Afternoon', hours: '12–18' },
  { id: 'evening', label: 'Evening', hours: '18–00' },
  { id: 'night', label: 'Night', hours: '00–06' },
]
