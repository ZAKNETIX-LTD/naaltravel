import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { holidayPackages } from '../../data/deals'
import { formatDealDate, formatMoney } from '../../lib/format'
import { useOpenDeal } from '../../lib/openDeal'

export function HolidayDeals() {
  const openDeal = useOpenDeal()
  const [index, setIndex] = useState(0)
  const pack = holidayPackages[index]
  if (!pack) return null

  const [firstPhoto, secondPhoto] = pack.gallery

  function go(step: number) {
    setIndex((current) => (current + step + holidayPackages.length) % holidayPackages.length)
  }

  return (
    <section className="relative min-h-[34rem] overflow-hidden text-white sm:min-h-[36rem]">
      <img src={pack.hero} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-black/55" />
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-16">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-naall-gold">NAALL desk</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
            Stay a little <span className="text-naall-gold-light">longer</span>
          </h2>
          <p className="mt-6 text-xl font-bold sm:text-2xl">{pack.title}</p>
          <p className="mt-1 text-sm text-white/75">{pack.kind}</p>
          <p className="mt-4 inline-flex rounded-full bg-naall-gold/20 px-3 py-1 text-xs font-semibold text-naall-gold-light">
            {pack.badge}
          </p>
          <p className="mt-4 text-sm text-white/80">
            Window from {formatDealDate(pack.validFrom)} · out of {pack.fromAirport.city}
          </p>
          <p className="mt-3 max-w-md text-sm leading-6 text-white/75">{pack.perks}</p>
          <p className="mt-6 text-sm text-white/60">From</p>
          <p className="text-3xl font-bold">{formatMoney(pack.price)}</p>
          <button
            type="button"
            onClick={() =>
              openDeal({
                from: pack.origin,
                to: pack.cities[0],
                departDate: pack.departDate,
                returnDate: pack.returnDate,
                extraStops: pack.cities.slice(1),
                midDate: pack.midDate,
              })
            }
            className="mt-6 rounded-md border border-naall-gold px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-naall-gold hover:text-naall-deep"
          >
            View package
          </button>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-5">
          <div className="relative h-64 w-full max-w-md sm:h-72">
            {firstPhoto ? (
              <img
                src={firstPhoto}
                alt=""
                className="absolute top-0 left-0 h-[82%] w-[72%] rounded-[1.75rem] object-cover shadow-2xl ring-1 ring-white/25"
              />
            ) : null}
            {secondPhoto ? (
              <img
                src={secondPhoto}
                alt=""
                className="absolute right-0 bottom-0 h-[58%] w-[58%] rounded-[1.75rem] object-cover shadow-2xl ring-4 ring-black/35"
              />
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => go(-1)}
              className="grid size-11 place-items-center rounded-full border border-white/50 text-white hover:bg-white/15"
              aria-label="Previous package"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-xs font-semibold tracking-wide text-white/70">
              {index + 1} / {holidayPackages.length}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              className="grid size-11 place-items-center rounded-full border border-white/50 text-white hover:bg-white/15"
              aria-label="Next package"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
