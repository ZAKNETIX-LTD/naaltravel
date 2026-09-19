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

const cabins: CabinClass[] = ['economy', 'business', 'first']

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

function SwapGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-5 text-naall-navy sm:size-8', className)} fill="currentColor" aria-hidden>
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
  const fieldLine = compact
    ? 'col-span-full min-w-0 border-b border-slate-100 py-1.5 lg:col-span-1 lg:border-0 lg:py-0'
    : 'col-span-full border-b border-slate-200 pb-4 lg:col-span-1'
  const fromLabel = compact ? 'From' : 'From Where ?'
  const toLabel = compact ? 'To' : 'To Where ?'
  const departLabel = compact ? 'Depart' : 'Leaving On ?'
  const returnLabel = compact ? 'Return' : 'Returning On ?'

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
      <div className={cn('overflow-y-auto pr-1', compact ? 'max-h-[32vh] space-y-3' : 'max-h-[40vh] space-y-6 md:space-y-3')}>
        {legs.map((leg, index) => (
          <div key={index} className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)_auto] lg:items-end">
            <AirportField
              compact={compact}
              label={fromLabel}
              value={leg.from}
              exclude={leg.to?.code}
              onChange={(from) => updateLeg(index, { from })}
              className={fieldLine}
            />
            <div
              className={cn(
                'col-span-full flex justify-center lg:col-span-1 lg:h-full lg:items-center lg:justify-center',
                compact ? 'py-0 lg:pb-0' : 'py-1 lg:py-0 lg:pb-6',
              )}
            >
              <span className="grid size-8 place-items-center rounded-full bg-white shadow-md ring-1 ring-slate-200 lg:size-auto lg:bg-transparent lg:shadow-none lg:ring-0">
                <SwapGlyph className={compact ? 'size-4 sm:size-4' : undefined} />
              </span>
            </div>
            <AirportField
              compact={compact}
              label={toLabel}
              value={leg.to}
              exclude={leg.from?.code}
              onChange={(to) => updateLeg(index, { to })}
              className={fieldLine}
            />
            <TravelDateField
              compact={compact}
              label={departLabel}
              value={leg.date}
              onChange={(date) => updateLeg(index, { date })}
              className={cn('h-auto md:h-full', compact ? 'min-w-0 border-b border-slate-100 py-1.5 lg:border-0 lg:py-0' : 'border-b border-slate-200 pb-4')}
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
          compact
            ? 'grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap sm:gap-x-4 sm:gap-y-1'
            : cn(
                'grid grid-cols-2 lg:items-end gap-2 sm:gap-4 lg:gap-6',
                search.tripType === 'roundtrip'
                  ? 'lg:grid-cols-[1fr_32px_1fr_1fr_1fr_1fr]'
                  : 'lg:grid-cols-[1fr_32px_1fr_1fr_1fr]',
              ),
        )}
      >
        <AirportField
          compact={compact}
          label={fromLabel}
          value={search.from}
          exclude={search.to?.code}
          onChange={(from) => setSearch({ from })}
          className={cn(fieldLine, compact && 'sm:max-w-[14rem] sm:flex-none')}
        />
        <div
          className={cn(
            'col-span-full flex justify-center lg:col-span-1 lg:h-full lg:items-center lg:justify-center',
            compact ? 'py-0 sm:shrink-0 sm:self-end sm:pb-1' : 'py-1 lg:py-0 lg:pb-6',
          )}
        >
          <button
            type="button"
            onClick={swapAirports}
            aria-label="Swap airports"
            className={cn(
              'grid place-items-center rounded-full bg-white shadow-md ring-1 ring-slate-200 lg:bg-transparent lg:shadow-none lg:ring-0',
              compact ? 'size-8' : 'size-9 lg:size-auto',
            )}
          >
            <SwapGlyph className={compact ? 'size-4 sm:size-4' : undefined} />
          </button>
        </div>
        <AirportField
          compact={compact}
          label={toLabel}
          value={search.to}
          exclude={search.from?.code}
          onChange={(to) => setSearch({ to })}
          className={cn(fieldLine, compact && 'sm:max-w-[14rem] sm:flex-none')}
        />
        <TravelDateField
          compact={compact}
          label={departLabel}
          value={search.departDate}
          onChange={(departDate) => setSearch({ departDate })}
          className={cn(
            'col-span-full h-auto min-w-0 md:h-full lg:col-span-1',
            compact ? 'border-b border-slate-100 py-1.5 sm:w-32 lg:border-0 lg:py-0' : 'border-b border-slate-200 pb-4',
          )}
        />
        {search.tripType === 'roundtrip' ? (
          <TravelDateField
            compact={compact}
            label={returnLabel}
            value={search.returnDate}
            min={search.departDate ? parseISO(search.departDate) : undefined}
            onChange={(returnDate) => setSearch({ returnDate })}
            className={cn(
              'col-span-full h-auto min-w-0 md:h-full lg:col-span-1',
              compact ? 'border-b border-slate-100 py-1.5 sm:w-32 lg:border-0 lg:py-0' : 'border-b border-slate-200 pb-4',
            )}
          />
        ) : null}
        <div
          className={cn(
            'col-span-full h-auto w-full min-w-0 md:h-full lg:col-span-1',
            compact ? 'border-b border-slate-100 py-1.5 sm:w-32 lg:border-0 lg:py-0' : 'border-b border-slate-200 pb-4',
          )}
        >
          <PassengerCabinField
            compact={compact}
            passengers={search.passengers}
            onPassengersChange={(passengers) => setSearch({ passengers })}
            className="h-auto min-w-0 md:h-full lg:w-full"
          />
        </div>
      </div>
    )

  const formBody = (
    <form
      onSubmit={onSubmit}
      className={cn(
        compact
          ? 'bg-transparent p-0'
          : '-mt-px rounded-b-2xl bg-white px-4 pt-4 pb-5 shadow-sm sm:rounded-b-md sm:rounded-tr-md sm:px-7 sm:pt-5 sm:pb-6 md:pr-7 md:pl-12',
      )}
    >
      <div className={cn('flex flex-wrap items-center', compact ? 'mb-2 gap-2 sm:gap-4' : 'mb-4 gap-3 sm:mb-6 sm:gap-6')}>
        <div className={cn('flex min-w-0 flex-wrap items-center font-medium', compact ? 'gap-x-3 gap-y-1' : 'w-full gap-x-4 gap-y-2 sm:w-auto sm:gap-6 md:gap-10')}>
          {tripTypes.map((type) => (
            <label key={type.id} className={cn('flex cursor-pointer items-center', compact ? 'gap-1' : 'gap-1 md:gap-3')}>
              <span className="text-xs sm:text-sm">{type.label}</span>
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
          className={cn(
            'rounded-md border border-slate-300 bg-white text-naall-ink',
            compact ? 'h-8 w-auto px-2 text-xs' : 'h-11 w-full px-3 py-2 text-base lg:h-10 lg:w-52 lg:px-2 lg:text-xs',
          )}
        >
          {cabins.map((cabin) => (
            <option key={cabin} value={cabin}>
              {cabinLabel(cabin)}
            </option>
          ))}
        </select>
        {search.tripType === 'multicity' ? (
          <PassengerCabinField
            compact={compact}
            passengers={search.passengers}
            onPassengersChange={(passengers) => setSearch({ passengers })}
            className="w-full lg:w-auto"
          />
        ) : null}
        {compact ? (
          <button
            type="submit"
            className="ml-auto h-8 shrink-0 rounded-md bg-naall-navy px-4 text-xs font-semibold text-white hover:bg-naall-deep"
          >
            Find Flight
          </button>
        ) : null}
      </div>

      <div className={cn(compact ? '' : 'space-y-2 sm:space-y-4')}>{fields}</div>

      <div
        className={cn(
          'flex flex-col items-stretch justify-between md:flex-row',
          compact ? 'mt-2 gap-2 pt-2' : 'gap-4 pt-6 sm:items-center sm:gap-6 sm:pt-[42px] md:gap-4',
        )}
      >
        <div className={cn('flex flex-col items-start sm:flex-row sm:items-center', compact ? 'gap-2' : 'gap-3 sm:gap-6 md:gap-5')}>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-normal text-naall-ink">
            {compact ? 'Flexible dates' : 'My dates are flexible (+/- 3 days)'}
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-naall-navy px-4 py-2 text-xs font-medium text-naall-navy sm:w-auto"
            >
              <Plus className="size-4" />
              Add another destination
            </button>
          ) : null}
        </div>
        {compact ? null : (
          <button
            type="submit"
            className="h-auto w-full rounded-md bg-naall-navy px-5 py-3 text-sm font-semibold text-white hover:bg-naall-deep sm:w-auto sm:px-10 sm:py-[18px] sm:text-base"
          >
            Find Flight
          </button>
        )}
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
    </form>
  )

  if (compact) return formBody

  return (
    <div className="mx-auto max-w-7xl pb-10 sm:mt-10 sm:pb-14 xl:max-w-full">
      <SearchTabs />
      {formBody}
    </div>
  )
}
