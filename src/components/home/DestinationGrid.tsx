import { useNavigate } from 'react-router-dom'
import { featuredDestinations } from '../../data/destinations'
import { airportByCode } from '../../data/airports'
import { formatMoney } from '../../lib/format'
import { useBookingStore } from '../../store/bookingStore'

export function DestinationGrid() {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const setSearch = useBookingStore((state) => state.setSearch)
  const replaceSearch = useBookingStore((state) => state.replaceSearch)
  const selectOutbound = useBookingStore((state) => state.selectOutbound)
  const selectInbound = useBookingStore((state) => state.selectInbound)

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="mb-8 flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-naall-gold">Cheap flights from Nigeria</p>
          <h2 className="mt-2 text-2xl font-bold text-naall-navy sm:text-3xl">Where should we send you?</h2>
        </div>
        <p className="w-full min-w-0 max-w-md text-sm text-slate-500">
          Tap a city to fill the search with Lagos as origin. Sample starting fares — live inventory comes next.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {featuredDestinations.map((destination) => (
          <button
            key={destination.code}
            type="button"
            onClick={() => {
              const next = {
                ...search,
                from: search.from ?? airportByCode('LOS') ?? null,
                to: destination.airport,
              }
              setSearch({ to: destination.airport })
              selectOutbound(null)
              selectInbound(null)
              replaceSearch(next)
              navigate('/flights')
            }}
            className="group overflow-hidden rounded-3xl bg-white text-left shadow-sm ring-1 ring-slate-200 hover:shadow-xl"
          >
            <div className="relative h-48 overflow-hidden">
              <img
                src={destination.image}
                alt={destination.airport.city}
                className="size-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-linear-to-t from-naall-deep/80 to-transparent" />
              <p className="absolute bottom-3 left-4 text-sm font-semibold text-naall-gold">{destination.region}</p>
            </div>
            <div className="p-4">
              <p className="text-xl font-bold text-naall-ink">{destination.airport.city}</p>
              <p className="text-sm text-slate-500">{destination.airport.name}</p>
              <p className="mt-3 text-sm font-semibold text-naall-navy">
                from {formatMoney(destination.fromPrice)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
