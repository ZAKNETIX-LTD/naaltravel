import { useEffect, useRef, useState } from 'react'
import { searchAirports } from '../../data/airports'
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
}

function placeKey(airport: Airport) {
  return `${airport.kind ?? 'airport'}:${airport.code}`
}

export function AirportField({ label, value, exclude, onChange, className }: AirportFieldProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [remote, setRemote] = useState<Airport[]>([])
  const [loading, setLoading] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const q = query.trim()
  const options = (q.length < 2 ? [] : remote).filter((airport) => airport.code !== exclude)

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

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
        className="flex h-full w-full flex-col items-start justify-start px-0 py-1 text-left sm:py-2"
      >
        <span className="mb-1 text-xs font-light text-slate-500">{label}</span>
        <span className="space-y-0.5 sm:space-y-1">
          <span className="block truncate text-base font-bold text-naall-ink sm:text-xl">
            {value ? `${value.city} (${value.code})` : 'Select location'}
          </span>
          {value ? <span className="block truncate text-xs font-light text-slate-500 sm:text-sm">{value.name}</span> : null}
        </span>
      </button>
      {open ? (
        <FieldSheet
          open={open}
          title={label}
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
          <ul className="max-h-[50dvh] overflow-y-auto py-1 sm:max-h-64">
            {q.length < 2 ? (
              <li className="px-3 py-3 text-center text-sm text-slate-500">Type at least 2 letters</li>
            ) : loading && options.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-slate-500">Searching…</li>
            ) : options.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-slate-500">No airports found</li>
            ) : (
              options.map((airport) => (
                <li key={placeKey(airport)}>
                  <button
                    type="button"
                    className="w-full p-3 text-left hover:bg-slate-50"
                    onClick={() => {
                      onChange(airport)
                      setQuery('')
                      setRemote([])
                      setOpen(false)
                    }}
                  >
                    <span className="block font-medium">
                      {airport.city} ({airport.code})
                    </span>
                    <span className="block text-sm text-slate-500">
                      {airport.kind === 'city' ? `${airport.name} · ${airport.country}` : `${airport.name}, ${airport.country}`}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </FieldSheet>
      ) : null}
    </div>
  )
}
