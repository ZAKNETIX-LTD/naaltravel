import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { addDays, format, parseISO } from 'date-fns'
import { Plus, Trash2 } from 'lucide-react'
import { cabinLabel } from '../../lib/format'
import { cn } from '../../lib/cn'
import { useBookingStore } from '../../store/bookingStore'
import type { CabinClass, MultiCityLeg, TripType } from '../../types/flight'
import { AirportField } from './AirportField'
import { PassengerCabinField } from './PassengerCabinField'
import { SearchTabs } from './SearchTabs'
import { TravelDateField } from './TravelDateField'

const tripTypes: { id: TripType; label: string }[] = [
  { id: 'oneway', label: 'One Way' },
  { id: 'roundtrip', label: 'Round Trip' },
  { id: 'multicity', label: 'Multi City' },
]

const cabins: CabinClass[] = ['economy', 'premium', 'business', 'first']

const fieldLine = 'col-span-full border-b border-slate-200 pb-4 lg:col-span-1'

function emptyLeg(): MultiCityLeg {
  return { from: null, to: null, date: format(addDays(new Date(), 3), 'yyyy-MM-dd') }
}

function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        'grid size-4 place-items-center rounded-full border',
        checked ? 'border-naall-gold' : 'border-slate-400',
      )}
    >
      {checked ? <span className="size-2.5 rounded-full bg-naall-gold" /> : null}
    </span>
  )
}

function SwapGlyph() {
  return (
    <svg viewBox="0 0 32 32" className="size-5 text-naall-navy sm:size-8" fill="currentColor" aria-hidden>
      <path d="M18 4.5 28 14l-10 9.5V4.5Z" />
      <path d="M14 27.5 4 18l10-9.5v19Z" />
    </svg>
  )
}

export function FlightSearchForm({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const setSearch = useBookingStore((state) => state.setSearch)
  const replaceSearch = useBookingStore((state) => state.replaceSearch)
  const [error, setError] = useState('')
  const legs = search.legs ?? []

  function swapAirports() {
    setSearch({ from: search.to, to: search.from })
  }

  function updateLeg(index: number, patch: Partial<MultiCityLeg>) {
    const nextLegs = legs.map((leg, i) => (i === index ? { ...leg, ...patch } : leg))
    if (index === 0) {
      setSearch({
        legs: nextLegs,
        from: patch.from !== undefined ? patch.from : search.from,
        to: patch.to !== undefined ? patch.to : search.to,
        departDate: patch.date ?? search.departDate,
      })
      return
    }
    setSearch({ legs: nextLegs })
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (search.tripType === 'multicity') {
      const invalid = legs.some(
        (leg) => !leg.from || !leg.to || leg.from.code === leg.to.code || !leg.date,
      )
      if (invalid) {
        setError('Please select departure and arrival locations for all flights.')
        return
      }
      setError('')
      replaceSearch({
        ...search,
        legs,
        flexibleDates: search.flexibleDates ?? false,
        from: legs[0]?.from ?? null,
        to: legs[legs.length - 1]?.to ?? null,
        departDate: legs[0]?.date ?? search.departDate,
      })
      navigate('/flights')
      return
    }
    if (!search.from || !search.to) {
      setError('Please select departure and arrival locations.')
      return
    }
    if (search.from.code === search.to.code) {
      setError('Departure and destination must be different.')
      return
    }
    if (!search.departDate) {
      setError('Please select a departure date.')
      return
    }
    if (search.tripType === 'roundtrip' && !search.returnDate) {
      setError('Please select a return date.')
      return
    }
    if (
      search.tripType === 'roundtrip' &&
      search.returnDate &&
      parseISO(search.returnDate) < parseISO(search.departDate)
    ) {
      setError('Return date must be after departure date.')
      return
    }
    setError('')
    replaceSearch(search)
    navigate('/flights')
  }

  const fields =
    search.tripType === 'multicity' ? (
      <div className="max-h-[30vh] space-y-6 overflow-y-auto pr-1 md:space-y-3">
        {legs.map((leg, index) => (
          <div key={index} className="grid grid-cols-2 gap-4 lg:grid-cols-[1fr_32px_1fr_1fr] lg:items-end">
            <AirportField
              label="From Where ?"
              value={leg.from}
              exclude={leg.to?.code}
              onChange={(from) => updateLeg(index, { from })}
              className={fieldLine}
            />
            <div className="col-span-full flex items-center justify-center lg:col-span-1 lg:pb-6">
              <SwapGlyph />
            </div>
            <AirportField
              label="To Where ?"
              value={leg.to}
              exclude={leg.from?.code}
              onChange={(to) => updateLeg(index, { to })}
              className={fieldLine}
            />
            <TravelDateField
              label="Leaving On ?"
              value={leg.date}
              onChange={(date) => updateLeg(index, { date })}
              className="h-auto border-b border-slate-200 pb-4 md:h-full"
            />
            {legs.length > 2 ? (
              <button
                type="button"
                className="col-span-full justify-self-end text-slate-400 hover:text-red-600 lg:col-span-1"
                onClick={() => setSearch({ legs: legs.filter((_, i) => i !== index) })}
                aria-label="Remove flight"
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </div>
        ))}
      </div>
    ) : (
      <div
        className={cn(
          'grid grid-cols-2 gap-2 sm:gap-4 lg:items-end lg:gap-6',
          search.tripType === 'roundtrip'
            ? 'lg:grid-cols-[1fr_32px_1fr_1fr_1fr_1fr]'
            : 'lg:grid-cols-[1fr_32px_1fr_1fr_1fr]',
        )}
      >
        <AirportField
          label="From Where ?"
          value={search.from}
          exclude={search.to?.code}
          onChange={(from) => setSearch({ from })}
          className={fieldLine}
        />
        <div className="col-span-full flex h-full items-center justify-center lg:col-span-1 lg:pb-6">
          <button type="button" onClick={swapAirports} aria-label="Swap airports">
            <SwapGlyph />
          </button>
        </div>
        <AirportField
          label="To Where ?"
          value={search.to}
          exclude={search.from?.code}
          onChange={(to) => setSearch({ to })}
          className={fieldLine}
        />
        <TravelDateField
          label="Leaving On ?"
          value={search.departDate}
          onChange={(departDate) => setSearch({ departDate })}
          className="h-auto border-b border-slate-200 pb-4 md:h-full"
        />
        {search.tripType === 'roundtrip' ? (
          <TravelDateField
            label="Returning On ?"
            value={search.returnDate}
            min={search.departDate ? parseISO(search.departDate) : undefined}
            onChange={(returnDate) => setSearch({ returnDate })}
            className="h-auto border-b border-slate-200 pb-4 md:h-full"
          />
        ) : null}
        <div
          className={cn(
            'h-auto w-full border-b border-slate-200 pb-4 md:h-full',
            search.tripType === 'roundtrip' && 'col-span-full lg:col-span-1',
          )}
        >
          <PassengerCabinField
            passengers={search.passengers}
            onPassengersChange={(passengers) => setSearch({ passengers })}
            className="h-auto md:h-full lg:w-full"
          />
        </div>
      </div>
    )

  const formBody = (
    <form
      onSubmit={onSubmit}
      className={cn(
        compact
          ? 'rounded-md bg-white px-5 py-5 ring-1 ring-slate-200'
          : '-mt-px rounded-b-md rounded-tr-md bg-white px-7 pb-6 pt-4 shadow-sm sm:pt-5 md:pl-12 md:pr-7',
      )}
    >
      <div className="mb-5 flex flex-wrap items-center gap-4 sm:mb-6 sm:gap-6">
        <div className="flex items-center gap-5 font-medium sm:gap-6 md:gap-10">
          {tripTypes.map((type) => (
            <label key={type.id} className="flex cursor-pointer items-center gap-1 md:gap-3">
              <span className="text-sm">{type.label}</span>
              <button
                type="button"
                onClick={() =>
                  setSearch({
                    tripType: type.id,
                    returnDate: type.id === 'roundtrip' ? search.returnDate || search.departDate : '',
                    legs:
                      type.id === 'multicity' && (!search.legs || search.legs.length < 2)
                        ? [
                            {
                              from: search.from,
                              to: search.to,
                              date: search.departDate,
                            },
                            emptyLeg(),
                          ]
                        : search.legs,
                  })
                }
                aria-label={type.label}
              >
                <Radio checked={search.tripType === type.id} />
              </button>
            </label>
          ))}
        </div>
        <select
          value={search.cabin}
          onChange={(event) => setSearch({ cabin: event.target.value as CabinClass })}
          aria-label="Select cabin class"
          className="h-10 w-full rounded-md border border-slate-300 bg-white px-2 py-2 text-xs text-naall-ink lg:w-52"
        >
          {cabins.map((cabin) => (
            <option key={cabin} value={cabin}>
              {cabinLabel(cabin)}
            </option>
          ))}
        </select>
        {search.tripType === 'multicity' ? (
          <PassengerCabinField
            passengers={search.passengers}
            onPassengersChange={(passengers) => setSearch({ passengers })}
            className="w-full lg:w-auto"
          />
        ) : null}
      </div>

      <div className="space-y-2 sm:space-y-4">{fields}</div>

      <div className="flex flex-col items-center justify-between gap-6 pt-6 sm:pt-[42px] md:flex-row md:gap-4">
        <div className="flex items-center gap-6 md:gap-5">
          <label className="inline-flex cursor-pointer items-center gap-3 text-xs font-normal text-naall-ink">
            My dates are flexible (+/- 3 days)
            <input
              type="checkbox"
              checked={search.flexibleDates ?? false}
              onChange={(event) => setSearch({ flexibleDates: event.target.checked })}
              className="size-4 rounded-sm border-slate-400 accent-naall-navy"
            />
          </label>
          {search.tripType === 'multicity' && legs.length < 5 ? (
            <button
              type="button"
              onClick={() => {
                const last = legs[legs.length - 1]
                setSearch({
                  legs: [
                    ...legs,
                    {
                      from: last?.to ?? null,
                      to: null,
                      date: last?.date
                        ? format(addDays(parseISO(last.date), 3), 'yyyy-MM-dd')
                        : emptyLeg().date,
                    },
                  ],
                })
              }}
              className="inline-flex items-center gap-2 rounded-md border border-naall-navy px-4 py-2 text-xs font-medium text-naall-navy"
            >
              <Plus className="size-4" />
              Add another destination
            </button>
          ) : null}
        </div>
        <button
          type="submit"
          className="h-auto rounded-md bg-naall-navy px-5 py-3 text-xs font-semibold text-white hover:bg-naall-deep sm:px-10 sm:py-[18px] sm:text-base"
        >
          Find Flight
        </button>
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
    </form>
  )

  if (compact) return formBody

  return (
    <div className="mx-auto max-w-7xl pb-14 sm:mt-10 xl:max-w-full">
      <SearchTabs />
      {formBody}
    </div>
  )
}
