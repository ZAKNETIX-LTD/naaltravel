import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { airports, searchAirports } from '../../data/airports'
import { fetchAirports } from '../../lib/flightApi'
import { cn } from '../../lib/cn'
import type { Airport } from '../../types/flight'
import { FieldSheet } from './FieldSheet'

type AirportFieldProps = {
  label: string
  value: Airport | null
  exclude?: string
  onChange: (airport: Airport) => void
  className?: string
  compact?: boolean
  variant?: 'default' | 'compact' | 'strip'
  pin?: 'from' | 'to'
}

function placeKey(airport: Airport) {
  return `${airport.kind ?? 'airport'}:${airport.code}`
}

export function AirportField({
  label,
  value,
  exclude,
  onChange,
  className,
  compact = false,
  variant,
  pin,
}: AirportFieldProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [remote, setRemote] = useState<Airport[]>([])
  const [loading, setLoading] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const tone = variant ?? (compact ? 'compact' : 'default')
  const q = query.trim()
  const options = (q.length < 2 ? [] : remote).filter((airport) => airport.code !== exclude)
  // Before typing, offer the desk's own airports so the picker is never an empty panel.
  const shortlist = airports.filter((airport) => airport.code !== exclude)

  function pick(airport: Airport) {
    onChange(airport)
    setQuery('')
    setRemote([])
    setOpen(false)
  }

  function renderOption(airport: Airport) {
    return (
      <li key={placeKey(airport)}>
        <button
          type="button"
          className="w-full p-3 text-left hover:bg-slate-50"
          // Keep the search input from stealing the gesture before click fires.
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => pick(airport)}
        >
          <span className="block font-medium">
            {airport.city} ({airport.code})
          </span>
          <span className="block text-sm text-slate-500">
            {airport.kind === 'city' ? `${airport.name} · ${airport.country}` : `${airport.name}, ${airport.country}`}
          </span>
        </button>
      </li>
    )
  }

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    if (q.length < 2) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      setLoading(true)
      void fetchAirports(q)
        .then((rows) => {
          if (!cancelled) setRemote(rows)
        })
        .catch(() => {
          if (!cancelled) setRemote(searchAirports(q))
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 280)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [open, q])

  return (
    <div ref={rootRef} className={cn('relative flex min-h-0 min-w-0 cursor-pointer items-center lg:h-full', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex h-full w-full min-w-0 text-left',
          tone === 'strip' ? 'items-center gap-2.5 py-1' : 'flex-col items-start justify-start',
          tone === 'compact' ? 'px-0 py-0.5' : tone === 'default' ? 'px-0 py-1 sm:py-2' : '',
        )}
      >
        {tone === 'strip' ? (
          <>
            <span
              className={cn(
                'grid size-8 shrink-0 place-items-center rounded-full',
                pin === 'to' ? 'bg-[#f7f1dc] text-naall-gold' : 'bg-naall-navy text-white',
              )}
            >
              <MapPin className="size-3.5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold tracking-[0.16em] text-slate-400">{label}</span>
              <span className="block truncate text-sm font-bold text-naall-ink">{value?.city ?? 'Select city'}</span>
              <span className="block text-xs text-slate-500">{value?.code ?? 'IATA'}</span>
            </span>
          </>
        ) : (
          <>
            <span className={cn('text-xs font-light text-slate-500', compact ? 'mb-0.5' : 'mb-1')}>{label}</span>
            <span className={cn(compact ? '' : 'space-y-0.5 sm:space-y-1')}>
              <span className={cn('block truncate font-bold text-naall-ink', compact ? 'text-sm' : 'text-base sm:text-xl')}>
                {value ? `${value.city} (${value.code})` : 'Select location'}
              </span>
              {value && !compact ? (
                <span className="block truncate text-xs font-light text-slate-500 sm:text-sm">{value.name}</span>
              ) : null}
            </span>
          </>
        )}
      </button>
      {open ? (
        <FieldSheet
          open={open}
          title={label}
          anchorRef={rootRef}
          onClose={() => {
            setOpen(false)
            setQuery('')
          }}
        >
          <div className="relative border-b border-slate-100 p-0 sm:p-3">
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type airport, city, or country"
              className="w-full rounded-md border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-naall-navy sm:py-2 sm:text-sm"
            />
          </div>
          <ul className="min-h-[38dvh] py-1 sm:min-h-0 sm:max-h-80 sm:overflow-y-auto">
            {q.length < 2 ? (
              <>
                <li className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Popular departures
                </li>
                {shortlist.map(renderOption)}
              </>
            ) : loading && options.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-slate-500">Searching…</li>
            ) : options.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-slate-500">No airports found</li>
            ) : (
              options.map(renderOption)
            )}
          </ul>
        </FieldSheet>
      ) : null}
    </div>
  )
}
