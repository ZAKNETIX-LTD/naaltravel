import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { format, parseISO, startOfDay } from 'date-fns'
import { ArrowLeftRight, Search, SlidersHorizontal } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import { AirportField } from './AirportField'
import { FieldSheet } from './FieldSheet'
import { PassengerCabinField } from './PassengerCabinField'
import { cn } from '../../lib/cn'
import { useBookingStore } from '../../store/bookingStore'
import type { TripType } from '../../types/flight'

type ResultsSearchBarProps = {
  onToggleFilters: () => void
  filtersOpen?: boolean
}

function tripLabel(type: TripType) {
  if (type === 'roundtrip') return 'Return'
  if (type === 'multicity') return 'Multi-city'
  return 'One way'
}

export function ResultsSearchBar({ onToggleFilters, filtersOpen }: ResultsSearchBarProps) {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const setSearch = useBookingStore((state) => state.setSearch)
  const replaceSearch = useBookingStore((state) => state.replaceSearch)
  const [datesOpen, setDatesOpen] = useState(false)
  const datesRef = useRef<HTMLDivElement>(null)
  const isRound = search.tripType === 'roundtrip'
  const isMulti = search.tripType === 'multicity'

  const dateLine = isMulti
    ? `${(search.legs || []).length} sectors`
    : isRound && search.returnDate
      ? `${format(parseISO(search.departDate), 'd MMM')} – ${format(parseISO(search.returnDate), 'd MMM')}`
      : search.departDate
        ? format(parseISO(search.departDate), 'd MMM yyyy')
        : 'Choose dates'

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    replaceSearch(search)
    navigate('/flights')
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-wrap items-stretch gap-2 rounded-[1.6rem] border border-slate-200 bg-white px-2 py-2 shadow-[0_10px_40px_-28px_rgba(0,48,135,0.45)] sm:px-3"
    >
      <div className="min-w-[9.5rem] flex-1">
        <AirportField
          variant="strip"
          pin="from"
          label="From"
          value={search.from}
          exclude={search.to?.code}
          onChange={(from) => setSearch({ from })}
        />
      </div>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => setSearch({ from: search.to, to: search.from })}
          aria-label="Swap airports"
          className="relative z-10 -mx-2 grid size-9 place-items-center rounded-full bg-naall-navy text-white ring-4 ring-white"
        >
          <ArrowLeftRight className="size-4" />
        </button>
      </div>
      <div className="min-w-[9.5rem] flex-1">
        <AirportField
          variant="strip"
          pin="to"
          label="To"
          value={search.to}
          exclude={search.from?.code}
          onChange={(to) => setSearch({ to })}
        />
      </div>
      <div ref={datesRef} className="min-w-[10rem] flex-1">
        <button
          type="button"
          onClick={() => setDatesOpen((value) => !value)}
          className="flex w-full items-center gap-2 py-1 text-left"
        >
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold tracking-[0.16em] text-slate-400">Dates</span>
            <span className="block truncate text-sm font-bold text-naall-ink">{dateLine}</span>
            <span className="block text-xs text-slate-500">{tripLabel(search.tripType)}</span>
          </span>
        </button>
        {datesOpen ? (
          <FieldSheet
            open={datesOpen}
            title="Travel dates"
            onClose={() => setDatesOpen(false)}
            anchorRef={datesRef}
            className="w-max max-w-[calc(100vw-1.5rem)] p-3"
          >
            <div className="mb-3 flex gap-2">
              {([
                ['oneway', 'One way'],
                ['roundtrip', 'Return'],
                ['multicity', 'Multi-city'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    setSearch({
                      tripType: id,
                      returnDate: id === 'roundtrip' ? search.returnDate || search.departDate : '',
                    })
                  }
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-semibold',
                    search.tripType === id ? 'bg-naall-navy text-white' : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className={cn('grid gap-4', isRound ? 'lg:grid-cols-2' : '')}>
              <div>
                <p className="mb-2 text-xs font-semibold text-naall-navy">Depart</p>
                <DayPicker
                  mode="single"
                  selected={search.departDate ? parseISO(search.departDate) : undefined}
                  onSelect={(next) => {
                    if (!next) return
                    setSearch({ departDate: format(next, 'yyyy-MM-dd') })
                    if (!isRound) setDatesOpen(false)
                  }}
                  disabled={{ before: startOfDay(new Date()) }}
                />
              </div>
              {isRound ? (
                <div>
                  <p className="mb-2 text-xs font-semibold text-naall-navy">Return</p>
                  <DayPicker
                    mode="single"
                    selected={search.returnDate ? parseISO(search.returnDate) : undefined}
                    onSelect={(next) => {
                      if (!next) return
                      setSearch({ returnDate: format(next, 'yyyy-MM-dd') })
                      setDatesOpen(false)
                    }}
                    disabled={{ before: search.departDate ? parseISO(search.departDate) : startOfDay(new Date()) }}
                  />
                </div>
              ) : null}
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={search.flexibleDates ?? false}
                onChange={(event) => setSearch({ flexibleDates: event.target.checked })}
                className="accent-naall-navy"
              />
              Flexible ±3 days
            </label>
          </FieldSheet>
        ) : null}
      </div>
      <div className="min-w-[7.5rem]">
        <PassengerCabinField
          variant="strip"
          passengers={search.passengers}
          onPassengersChange={(passengers) => setSearch({ passengers })}
          cabin={search.cabin}
          onCabinChange={(cabin) => setSearch({ cabin })}
        />
      </div>
      <div className="flex items-center gap-2 py-1">
        <button
          type="submit"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-naall-gold px-5 text-sm font-bold text-naall-deep hover:bg-naall-gold-light"
        >
          <Search className="size-4" />
          Search
        </button>
        <button
          type="button"
          onClick={onToggleFilters}
          className={cn(
            'inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold lg:hidden',
            filtersOpen ? 'bg-naall-deep text-white' : 'bg-naall-navy text-white',
          )}
        >
          <SlidersHorizontal className="size-4" />
          Refine
        </button>
      </div>
    </form>
  )
}
