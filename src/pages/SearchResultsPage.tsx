import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'
import { FareGroupCard } from '../components/flights/FareGroupCard'
import { FlightFilters } from '../components/flights/FlightFilters'
import { FareSortBar } from '../components/flights/FareSortBar'
import { NearbyDatesStrip } from '../components/flights/NearbyDatesStrip'
import { ResultsSearchBar } from '../components/search/ResultsSearchBar'
import { formatMoney } from '../lib/format'
import {
  buildNearbyDatePlaceholders,
  fetchFlightOffers,
  fetchNearbyDatePrices,
  inboundFromOffer,
  type NearbyDatesResult,
} from '../lib/flightApi'
import { pairAmadeusMultiCity, pairAmadeusRoundTrips } from '../lib/amadeusTransform'
import { stampOfferLock } from '../lib/offerLock'
import { offersTotal } from '../lib/pricing'
import { timeBucket, type SortKey, type StopFilter, type TimeBucket } from '../lib/flightFilters'
import { groupSameFares, type FarePair } from '../lib/groupFares'
import { useBookingStore } from '../store/bookingStore'
import type { FlightOffer } from '../types/flight'

type Pair = FarePair

function pairDuration(pair: Pair) {
  const extra = pair.legs?.reduce((sum, leg) => sum + (leg.id === pair.outbound.id ? 0 : leg.durationMinutes), 0) ?? 0
  return pair.outbound.durationMinutes + (pair.returnFlight?.durationMinutes || 0) + extra
}

function pairStops(pair: Pair) {
  const extra = pair.legs?.reduce((sum, leg) => sum + (leg.id === pair.outbound.id ? 0 : leg.stops), 0) ?? 0
  return pair.outbound.stops + (pair.returnFlight?.stops || 0) + extra
}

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
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [stops, setStops] = useState<StopFilter>('any')
  const [sort, setSort] = useState<SortKey>('cheapest')
  const [airlineFilter, setAirlineFilter] = useState<string[]>([])
  const [depTimes, setDepTimes] = useState<TimeBucket[]>([])
  const [arrTimes, setArrTimes] = useState<TimeBucket[]>([])
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const [nearby, setNearby] = useState<NearbyDatesResult | null>(null)
  const [nearbyLoading, setNearbyLoading] = useState(false)
  const nearbyReq = useRef(0)

  const isMulti = search.tripType === 'multicity'
  const isRound = search.tripType === 'roundtrip'
  const enabled = isMulti
    ? Boolean(search.legs?.length >= 2 && search.legs.every((leg) => leg.from && leg.to && leg.date))
    : Boolean(search.from && search.to && search.departDate && (!isRound || search.returnDate))

  const query = useQuery({
    queryKey: ['flights', search],
    queryFn: () => fetchFlightOffers(search),
    enabled,
  })

  const flights = query.data?.offers ?? []

  useEffect(() => {
    if (!enabled || isMulti || query.isFetching) {
      if (isMulti) setNearby(null)
      return
    }
    const priced = (query.data?.offers ?? []).filter((item) => item.offerLeg !== 'return' && item.offerLeg !== 'leg')
    const cheapest = priced.length ? Math.min(...priced.map((item) => item.price)) : null
    const currency = query.data?.offers?.[0]?.currency || 'NGN'
    setNearby(buildNearbyDatePlaceholders(search, cheapest, currency))
    const reqId = ++nearbyReq.current
    const timer = window.setTimeout(() => {
      setNearbyLoading(true)
      fetchNearbyDatePrices(search)
        .then((result) => {
          if (reqId !== nearbyReq.current) return
          if (result.mode === 'matrix' ? result.cells?.length : result.dates.length) setNearby(result)
        })
        .finally(() => {
          if (reqId === nearbyReq.current) setNearbyLoading(false)
        })
    }, 450)
    return () => window.clearTimeout(timer)
  }, [enabled, isMulti, query.data?.offers, query.isFetching, search])

  const rawPairs = useMemo(() => {
    if (isRound) {
      return pairAmadeusRoundTrips(flights).map((pair) => ({
        outbound: pair.outbound,
        returnFlight: pair.returnFlight,
        legs: undefined as FlightOffer[] | undefined,
      }))
    }
    if (isMulti) {
      return pairAmadeusMultiCity(flights).map((pair) => ({
        outbound: pair.outbound,
        returnFlight: undefined as FlightOffer | undefined,
        legs: pair.legs,
      }))
    }
    return flights
      .filter((item) => item.offerLeg !== 'return')
      .map((item) => ({ outbound: item, returnFlight: inboundFromOffer(item) || undefined, legs: undefined as FlightOffer[] | undefined }))
  }, [flights, isMulti, isRound])

  const airlines = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>()
    rawPairs.forEach((pair) => {
      const current = map.get(pair.outbound.airline.code)
      map.set(pair.outbound.airline.code, {
        name: pair.outbound.airline.name,
        count: (current?.count || 0) + 1,
      })
    })
    return Array.from(map, ([code, value]) => ({ code, name: value.name, count: value.count }))
  }, [rawPairs])

  const stopCounts = useMemo(
    () => ({
      nonstop: rawPairs.filter((pair) => pair.outbound.stops === 0).length,
      one: rawPairs.filter((pair) => pair.outbound.stops === 1).length,
      twoplus: rawPairs.filter((pair) => pair.outbound.stops >= 2).length,
    }),
    [rawPairs],
  )

  const ceiling = useMemo(() => {
    const priced = rawPairs.map((pair) => pair.outbound.price).filter((price) => price > 0)
    return priced.length ? Math.max(...priced) : 0
  }, [rawPairs])

  const pairs = useMemo(() => {
    const filtered = rawPairs.filter((pair) => {
      if (maxPrice != null && pair.outbound.price > maxPrice) return false
      if (airlineFilter.length && !airlineFilter.includes(pair.outbound.airline.code)) return false
      if (stops === 'nonstop' && pair.outbound.stops !== 0) return false
      if (stops === 'one' && pair.outbound.stops !== 1) return false
      if (stops === 'twoplus' && pair.outbound.stops < 2) return false
      const first = pair.outbound.segments[0]
      const last = pair.outbound.segments[pair.outbound.segments.length - 1]
      if (depTimes.length && first && !depTimes.includes(timeBucket(first.departAt))) return false
      if (arrTimes.length && last && !arrTimes.includes(timeBucket(last.arriveAt))) return false
      return true
    })
    const score = (pair: Pair) => pair.outbound.price + pairStops(pair) * 500000
    return [...filtered].sort((a, b) => {
      if (sort === 'fastest') return pairDuration(a) - pairDuration(b)
      if (sort === 'recommended') return score(a) - score(b)
      return a.outbound.price - b.outbound.price
    })
  }, [rawPairs, maxPrice, airlineFilter, stops, depTimes, arrTimes, sort])

  const groups = useMemo(() => {
    const score = (pair: Pair) => pair.outbound.price + pairStops(pair) * 500000
    return groupSameFares(pairs, (a, b) => {
      if (sort === 'fastest') return pairDuration(a) - pairDuration(b)
      if (sort === 'recommended') return score(a) - score(b)
      return a.outbound.price - b.outbound.price
    })
  }, [pairs, sort])

  const sortPrices = useMemo(() => {
    if (!rawPairs.length) return { cheapest: null, fastest: null, recommended: null }
    const cheapest = Math.min(...rawPairs.map((pair) => pair.outbound.price))
    const fastestPair = [...rawPairs].sort((a, b) => pairDuration(a) - pairDuration(b))[0]
    const recommendedPair = [...rawPairs].sort(
      (a, b) => a.outbound.price + pairStops(a) * 500000 - (b.outbound.price + pairStops(b) * 500000),
    )[0]
    return {
      cheapest,
      fastest: fastestPair?.outbound.price ?? null,
      recommended: recommendedPair?.outbound.price ?? null,
    }
  }, [rawPairs])

  const fareCurrency = flights.find((item) => item.currency)?.currency ?? outbound?.currency
  const selectedOffers: Array<FlightOffer | null> = isMulti ? selectedLegs : [outbound, isRound ? inbound : null]
  const total = offersTotal(search, selectedOffers)
  const canContinue = isMulti
    ? selectedLegs.length === (search.legs?.length ?? 0) && selectedLegs.length > 0
    : Boolean(outbound) && (!isRound || Boolean(inbound))

  function selectPair(outboundOffer: FlightOffer, returnFlight?: FlightOffer, legs?: FlightOffer[]) {
    stampOfferLock()
    if (isMulti) {
      const next = legs && legs.length ? legs : [outboundOffer]
      next.forEach((leg, index) => setSelectedLeg(index, leg))
      selectOutbound(next[0] || outboundOffer)
      selectInbound(next[1] || null)
      return
    }
    selectOutbound(outboundOffer)
    selectInbound(returnFlight || inboundFromOffer(outboundOffer))
  }

  const selectedId = isMulti ? selectedLegs[0]?.amadeusOfferId || selectedLegs[0]?.id : outbound?.amadeusOfferId || outbound?.id

  function resetFilters() {
    setStops('any')
    setAirlineFilter([])
    setDepTimes([])
    setArrTimes([])
    setMaxPrice(null)
  }

  const filters = (
    <FlightFilters
      stops={stops}
      onStops={setStops}
      stopCounts={stopCounts}
      depTimes={depTimes}
      onDepTimes={setDepTimes}
      arrTimes={arrTimes}
      onArrTimes={setArrTimes}
      airlines={airlines}
      airlineFilter={airlineFilter}
      onAirlines={setAirlineFilter}
      ceiling={ceiling}
      maxPrice={maxPrice}
      onMaxPrice={setMaxPrice}
      currency={fareCurrency}
      originCode={search.from?.code}
      destCode={search.to?.code}
      onReset={resetFilters}
    />
  )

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:py-6">
      {query.isFetching ? (
        <div className="mb-3 rounded-full bg-naall-navy px-4 py-2 text-sm font-medium text-white">Refreshing live fares…</div>
      ) : null}

      <ResultsSearchBar onToggleFilters={() => setFiltersOpen((value) => !value)} filtersOpen={filtersOpen} />

      <div className="mt-5 grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden h-fit rounded-3xl border border-slate-200 bg-white p-4 lg:sticky lg:top-24 lg:block">
          {filters}
        </aside>

        <div className="min-w-0 space-y-4 max-lg:pb-36">
          <NearbyDatesStrip
            data={nearby}
            loading={nearbyLoading}
            switching={query.isFetching}
            onSelectOneWay={(item) => {
              selectOutbound(null)
              selectInbound(null)
              setSearch({ departDate: item.date })
            }}
            onSelectRoundTrip={(cell) => {
              selectOutbound(null)
              selectInbound(null)
              setSearch({ departDate: cell.departureDate, returnDate: cell.returnDate })
            }}
          />

          <FareSortBar
            sort={sort}
            onChange={setSort}
            cheapest={sortPrices.cheapest}
            fastest={sortPrices.fastest}
            recommended={sortPrices.recommended}
            currency={fareCurrency}
            count={groups.length}
          />

          {query.data?.warning ? (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">{query.data.warning}</p>
          ) : null}
          {query.isLoading ? <p className="rounded-2xl bg-white p-6 text-slate-500">Finding live fares…</p> : null}
          {query.isError ? (
            <p className="rounded-2xl bg-white p-6 text-sm text-red-600">
              {(query.error as Error).message || 'Amadeus search failed.'} Try another date or city pair.
            </p>
          ) : null}
          {!query.isLoading && !query.isError && groups.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">
              No offers for this city pair and date. Try another date, cabin, or nearby airport.
            </p>
          ) : null}

          {groups.map((group) => (
            <FareGroupCard
              key={group.key}
              group={group}
              selectedId={selectedId}
              onSelect={(pair) => selectPair(pair.outbound, pair.returnFlight, pair.legs)}
              onContinue={() => navigate('/checkout')}
            />
          ))}
        </div>
      </div>

      {filtersOpen ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button type="button" className="absolute inset-0 bg-naall-deep/40" aria-label="Close filters" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,90vw)] flex-col bg-white p-4 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-bold text-naall-navy">Refine</p>
              <button type="button" onClick={() => setFiltersOpen(false)} className="grid size-9 place-items-center rounded-full bg-slate-100">
                <X className="size-4" />
              </button>
            </div>
            <div className="overflow-y-auto">{filters}</div>
          </div>
        </div>
      ) : null}

      <aside className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(11,31,74,0.12)] lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">{outbound ? outbound.airline.name : 'Pick a fare'}</p>
            <p className="text-lg font-bold text-naall-navy">{formatMoney(total, fareCurrency)}</p>
          </div>
          <button
            type="button"
            disabled={!canContinue}
            onClick={() => navigate('/checkout')}
            className="rounded-full bg-naall-gold px-5 py-2.5 text-sm font-bold text-naall-deep disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      </aside>
    </div>
  )
}
