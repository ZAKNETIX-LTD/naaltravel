import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { addDays, format, isBefore, parseISO, startOfDay } from 'date-fns'
import { ArrowLeft } from 'lucide-react'
import { FlightCard } from '../components/flights/FlightCard'
import { FlightSearchForm } from '../components/search/FlightSearchForm'
import { cabinLabel, formatDate, formatMoney, passengerSummary } from '../lib/format'
import { fetchFlightOffers, inboundFromOffer } from '../lib/flightApi'
import { offersTotal } from '../lib/pricing'
import { useBookingStore } from '../store/bookingStore'
import type { FlightOffer } from '../types/flight'

type StopFilter = 'any' | 'nonstop' | 'one'
type SortKey = 'price' | 'duration'

export function SearchResultsPage() {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const outbound = useBookingStore((state) => state.outbound)
  const inbound = useBookingStore((state) => state.inbound)
  const selectedLegs = useBookingStore((state) => state.selectedLegs)
  const selectOutbound = useBookingStore((state) => state.selectOutbound)
  const selectInbound = useBookingStore((state) => state.selectInbound)
  const setSelectedLeg = useBookingStore((state) => state.setSelectedLeg)
  const setSearch = useBookingStore((state) => state.setSearch)
  const [showSearch, setShowSearch] = useState(false)
  const [stops, setStops] = useState<StopFilter>('any')
  const [sort, setSort] = useState<SortKey>('price')

  const isMulti = search.tripType === 'multicity'
  const legs = search.legs ?? []
  const needsReturn = search.tripType === 'roundtrip'
  const multiDone = isMulti && selectedLegs.length === legs.length && legs.length > 0
  const legIndex = selectedLegs.length
  const currentLeg = multiDone ? undefined : legs[legIndex]
  const combinedReturn = Boolean(outbound?.returnSegments?.length) || (!outbound && needsReturn)
  const direction = needsReturn && outbound && !outbound.returnSegments?.length ? 'inbound' : 'outbound'

  const query = useQuery({
    queryKey: ['flights', search, direction, isMulti, legIndex, currentLeg],
    queryFn: async () => {
      if (isMulti) {
        if (!currentLeg?.from || !currentLeg.to || !currentLeg.date) return { offers: [] }
        return fetchFlightOffers(search, { direction: 'outbound', legIndex })
      }
      return fetchFlightOffers(search, { direction })
    },
    enabled: isMulti
      ? Boolean(!multiDone && currentLeg?.from && currentLeg.to && currentLeg.date)
      : Boolean(
          search.from &&
            search.to &&
            search.departDate &&
            (search.tripType !== 'roundtrip' || search.returnDate),
        ),
  })

  const offers = useMemo(() => {
    const rows = query.data?.offers ?? []
    const filtered = rows.filter((offer) => {
      if (stops === 'nonstop') return offer.stops === 0
      if (stops === 'one') return offer.stops === 1
      return true
    })
    return [...filtered].sort((a, b) =>
      sort === 'price' ? a.price - b.price : a.durationMinutes - b.durationMinutes,
    )
  }, [query.data, sort, stops])

  const fareCurrency = offers[0]?.currency ?? outbound?.currency
  const roundTripPair = needsReturn && (combinedReturn || Boolean(offers[0]?.returnSegments?.length))

  const heading = multiDone
    ? 'All flights selected'
    : isMulti
      ? `Choose flight ${legIndex + 1} of ${legs.length}`
      : roundTripPair && direction === 'outbound'
        ? 'Choose outbound and return'
        : direction === 'outbound'
          ? 'Choose outbound flight'
          : 'Choose return flight'

  const originCity = isMulti ? (currentLeg?.from?.city ?? legs[0]?.from?.city) : search.from?.city
  const destCity = isMulti ? (currentLeg?.to?.city ?? legs[legs.length - 1]?.to?.city) : search.to?.city

  const selectedOffers: Array<FlightOffer | null> = isMulti
    ? selectedLegs
    : [outbound, needsReturn ? inbound : null]

  const total = offersTotal(search, selectedOffers)
  const canContinue = isMulti
    ? selectedLegs.length === legs.length && legs.length > 0
    : Boolean(outbound) && (!needsReturn || Boolean(inbound))

  const dateChips = useMemo(() => {
    if (!search.flexibleDates || !search.departDate) return []
    const center = parseISO(search.departDate)
    return Array.from({ length: 7 }, (_, i) => addDays(center, i - 3)).filter(
      (date) => !isBefore(date, startOfDay(new Date())),
    )
  }, [search.departDate, search.flexibleDates])

  if (!isMulti && (!search.from || !search.to)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="mb-4 text-lg text-slate-600">Start with a flight search.</p>
        <Link to="/" className="font-semibold text-naall-blue">
          Go to search
        </Link>
      </div>
    )
  }

  function selectOffer(offer: FlightOffer) {
    if (isMulti) {
      setSelectedLeg(legIndex, offer)
      return
    }
    if (direction === 'outbound') {
      selectOutbound(offer)
      const inboundOffer = inboundFromOffer(offer)
      selectInbound(inboundOffer)
    } else {
      selectInbound(offer)
    }
  }

  const selectedId = isMulti
    ? selectedLegs[legIndex]?.id
    : direction === 'outbound'
      ? outbound?.id
      : inbound?.id

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-bold text-naall-ink">
              {originCity} → {destCity}
            </p>
            <p className="text-sm text-slate-500">
              {isMulti && currentLeg?.date
                ? formatDate(currentLeg.date)
                : formatDate(search.departDate)}
              {search.tripType === 'roundtrip' && search.returnDate ? ` – ${formatDate(search.returnDate)}` : ''}
              {' · '}
              {passengerSummary(search.passengers)} · {cabinLabel(search.cabin)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSearch((value) => !value)}
            className="text-sm font-semibold text-naall-blue"
          >
            {showSearch ? 'Hide search' : 'Edit search'}
          </button>
        </div>
        {showSearch ? (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <FlightSearchForm compact />
          </div>
        ) : null}
      </div>

      {dateChips.length > 0 && !isMulti ? (
        <div className="mb-4 flex gap-2 overflow-auto pb-1">
          {dateChips.map((date) => {
            const iso = format(date, 'yyyy-MM-dd')
            const active = iso === (direction === 'inbound' ? search.returnDate : search.departDate)
            return (
              <button
                key={iso}
                type="button"
                onClick={() =>
                  direction === 'inbound' ? setSearch({ returnDate: iso }) : setSearch({ departDate: iso })
                }
                className={
                  active
                    ? 'rounded-full bg-naall-navy px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-naall-navy ring-1 ring-slate-200'
                }
              >
                {format(date, 'EEE d MMM')}
              </button>
            )
          })}
        </div>
      ) : null}

      {direction === 'inbound' && !isMulti ? (
        <button
          type="button"
          onClick={() => selectOutbound(null)}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-naall-navy"
        >
          <ArrowLeft className="size-4" />
          Change outbound flight
        </button>
      ) : null}

      {isMulti && legIndex > 0 ? (
        <button
          type="button"
          onClick={() => setSelectedLeg(legIndex - 1, null)}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-naall-navy"
        >
          <ArrowLeft className="size-4" />
          Change previous flight
        </button>
      ) : null}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-naall-navy sm:text-2xl">{heading}</h1>
          {query.data?.officeId ? (
            <p className="mt-1 text-xs text-slate-500">Live Amadeus test · office {query.data.officeId}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['any', 'nonstop', 'one'] as StopFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setStops(value)}
              className={
                stops === value
                  ? 'rounded-full bg-naall-navy px-3 py-1 text-xs font-semibold text-white'
                  : 'rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200'
              }
            >
              {value === 'any' ? 'All stops' : value === 'nonstop' ? 'Non-stop' : '1 stop'}
            </button>
          ))}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-naall-navy ring-1 ring-slate-200"
          >
            <option value="price">Cheapest</option>
            <option value="duration">Fastest</option>
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <div className="max-lg:pb-40 space-y-3">
          {multiDone ? (
            <p className="rounded-2xl bg-white p-6 text-naall-navy">
              Every leg is selected. Continue to checkout when you are ready.
            </p>
          ) : null}
          {query.data?.warning ? (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">{query.data.warning}</p>
          ) : null}
          {query.isLoading ? <p className="rounded-2xl bg-white p-6 text-slate-500">Finding live Amadeus fares…</p> : null}
          {query.isError ? (
            <p className="rounded-2xl bg-white p-6 text-sm text-red-600">
              {(query.error as Error).message || 'Amadeus search failed.'} The test catalogue is thin — try a documented
              test pair such as MAD → JFK if Lagos routes return nothing.
            </p>
          ) : null}
          {!query.isLoading && !query.isError && !multiDone && offers.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">
              Amadeus test returned no offers for this city pair and date. Try another date, or a test route such as
              Madrid (MAD) to New York (JFK).
            </p>
          ) : null}
          {offers.map((offer) => (
            <FlightCard
              key={offer.id}
              offer={offer}
              selected={selectedId === offer.id}
              onSelect={() => selectOffer(offer)}
            />
          ))}
        </div>

        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:rounded-none max-lg:rounded-t-2xl max-lg:border-x-0 max-lg:border-t max-lg:p-4 max-lg:pb-[max(1rem,env(safe-area-inset-bottom))] max-lg:shadow-[0_-8px_30px_rgba(11,31,74,0.12)] lg:sticky lg:top-28">
          <div className="flex items-end justify-between gap-3 lg:block">
            <div className="min-w-0">
              <h2 className="mb-1 font-bold text-naall-navy lg:mb-3">Trip summary</h2>
              {isMulti ? (
                search.legs?.map((leg, index) => (
                  <p key={index} className="mt-2 hidden text-sm text-slate-600 lg:block">
                    {leg.from?.code} → {leg.to?.code}:{' '}
                    {selectedLegs[index]
                      ? `${selectedLegs[index].airline.name} · ${formatMoney(selectedLegs[index].price, selectedLegs[index].currency)}`
                      : 'Not selected'}
                  </p>
                ))
              ) : (
                <>
                  <p className="hidden text-sm text-slate-600 lg:block">
                    Outbound:{' '}
                    {outbound
                      ? `${outbound.airline.name} · ${formatMoney(outbound.price, outbound.currency)}`
                      : 'Not selected'}
                  </p>
                  {needsReturn ? (
                    <p className="mt-2 hidden text-sm text-slate-600 lg:block">
                      Return:{' '}
                      {inbound
                        ? inbound.price === 0
                          ? `${inbound.airline.name} · included`
                          : `${inbound.airline.name} · ${formatMoney(inbound.price, inbound.currency)}`
                        : 'Not selected'}
                    </p>
                  ) : null}
                </>
              )}
              <p className="text-xl font-bold text-naall-navy lg:mt-4 lg:text-2xl">{formatMoney(total, fareCurrency)}</p>
              <p className="hidden text-xs text-slate-500 lg:block">
                {fareCurrency && fareCurrency !== 'NGN'
                  ? `Amadeus test total in ${fareCurrency}, for all passengers.`
                  : 'Includes all passengers in this search'}
              </p>
            </div>
            <button
              type="button"
              disabled={!canContinue}
              onClick={() => navigate('/checkout')}
              className="shrink-0 rounded-xl bg-naall-gold px-4 py-2.5 text-sm font-bold text-naall-deep disabled:cursor-not-allowed disabled:opacity-50 lg:mt-4 lg:w-full"
            >
              Continue
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
