import type { ReactNode } from 'react'
import { formatMoney } from '../../lib/format'
import { TIME_BUCKETS, type StopFilter, type TimeBucket } from '../../lib/flightFilters'
import { cn } from '../../lib/cn'

type AirlineOption = { code: string; name: string; count: number }

type FlightFiltersProps = {
  stops: StopFilter
  onStops: (value: StopFilter) => void
  stopCounts: { nonstop: number; one: number; twoplus: number }
  depTimes: TimeBucket[]
  onDepTimes: (value: TimeBucket[]) => void
  arrTimes: TimeBucket[]
  onArrTimes: (value: TimeBucket[]) => void
  airlines: AirlineOption[]
  airlineFilter: string[]
  onAirlines: (codes: string[]) => void
  ceiling: number
  maxPrice: number | null
  onMaxPrice: (value: number | null) => void
  currency?: string
  originCode?: string
  destCode?: string
  onReset: () => void
}

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="border-b border-slate-100 py-3 last:border-b-0">
      <summary className="cursor-pointer list-none text-sm font-bold text-naall-navy [&::-webkit-details-marker]:hidden">
        {title}
      </summary>
      <div className="mt-3 space-y-2">{children}</div>
    </details>
  )
}

function TimePicks({
  value,
  onChange,
}: {
  value: TimeBucket[]
  onChange: (next: TimeBucket[]) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TIME_BUCKETS.map((bucket) => {
        const active = value.includes(bucket.id)
        return (
          <button
            key={bucket.id}
            type="button"
            onClick={() => onChange(toggle(value, bucket.id) as TimeBucket[])}
            className={cn(
              'rounded-xl px-2 py-2 text-left ring-1',
              active ? 'bg-naall-navy text-white ring-naall-navy' : 'bg-white text-slate-600 ring-slate-200',
            )}
          >
            <p className="text-[11px] font-semibold">{bucket.label}</p>
            <p className={cn('text-[10px]', active ? 'text-white/70' : 'text-slate-400')}>{bucket.hours}</p>
          </button>
        )
      })}
    </div>
  )
}

export function FlightFilters({
  stops,
  onStops,
  stopCounts,
  depTimes,
  onDepTimes,
  arrTimes,
  onArrTimes,
  airlines,
  airlineFilter,
  onAirlines,
  ceiling,
  maxPrice,
  onMaxPrice,
  currency,
  originCode,
  destCode,
  onReset,
}: FlightFiltersProps) {
  const stopRows: { id: StopFilter; label: string; count: number }[] = [
    { id: 'nonstop', label: 'Non-stop', count: stopCounts.nonstop },
    { id: 'one', label: '1 stop', count: stopCounts.one },
    { id: 'twoplus', label: '2+ stops', count: stopCounts.twoplus },
  ]

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-bold text-naall-navy">Refine</h2>
        <button type="button" onClick={onReset} className="text-xs font-semibold text-naall-gold">
          Clear
        </button>
      </div>

      <Section title="Stops">
        <label className="flex items-center justify-between gap-2 text-sm text-slate-600">
          <span className="flex items-center gap-2">
            <input type="radio" checked={stops === 'any'} onChange={() => onStops('any')} className="accent-naall-navy" />
            Any
          </span>
        </label>
        {stopRows.map((row) => (
          <label key={row.id} className="flex items-center justify-between gap-2 text-sm text-slate-600">
            <span className="flex items-center gap-2">
              <input
                type="radio"
                checked={stops === row.id}
                onChange={() => onStops(row.id)}
                className="accent-naall-navy"
              />
              {row.label}
            </span>
            <span className="text-xs text-slate-400">{row.count}</span>
          </label>
        ))}
      </Section>

      <Section title={originCode ? `Leave ${originCode}` : 'Departure window'}>
        <TimePicks value={depTimes} onChange={onDepTimes} />
      </Section>

      <Section title={destCode ? `Arrive ${destCode}` : 'Arrival window'}>
        <TimePicks value={arrTimes} onChange={onArrTimes} />
      </Section>

      {airlines.length ? (
        <Section title="Airlines">
          {airlines.map((airline) => {
            const active = airlineFilter.includes(airline.code)
            return (
              <label key={airline.code} className="flex items-center justify-between gap-2 text-sm text-slate-600">
                <span className="flex min-w-0 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => onAirlines(toggle(airlineFilter, airline.code))}
                    className="accent-naall-navy"
                  />
                  <span className="truncate">{airline.name}</span>
                </span>
                <span className="text-xs text-slate-400">{airline.count}</span>
              </label>
            )
          })}
        </Section>
      ) : null}

      {ceiling > 0 ? (
        <Section title="Fare ceiling">
          <p className="text-xs font-semibold text-naall-navy">{formatMoney(maxPrice ?? ceiling, currency)}</p>
          <input
            type="range"
            min={0}
            max={ceiling}
            value={maxPrice ?? ceiling}
            onChange={(event) => onMaxPrice(Number(event.target.value))}
            className="mt-2 w-full accent-naall-navy"
          />
        </Section>
      ) : null}
    </div>
  )
}
