import { Luggage } from 'lucide-react'
import { topDeals } from '../../data/deals'
import { brand } from '../../lib/brand'
import { formatDealDate, formatMoney } from '../../lib/format'
import { useOpenDeal } from '../../lib/openDeal'

export function TopDeals() {
  const openDeal = useOpenDeal()

  return (
    <section className="bg-[#f4f4f5]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-14">
        <h2 className="text-2xl font-bold text-naall-navy sm:text-3xl">Top Deals</h2>
        <p className="mt-1 text-sm text-slate-600">Round-trips the NAALL desk is watching.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {topDeals.map((deal) => (
            <button
              key={deal.id}
              type="button"
              onClick={() =>
                openDeal({
                  from: deal.from,
                  to: deal.to,
                  departDate: deal.departDate,
                  returnDate: deal.returnDate,
                })
              }
              className="overflow-hidden rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <img
                src={deal.image}
                alt={deal.city}
                className="h-40 w-full rounded-xl object-cover sm:h-44"
              />
              <div className="mt-3 flex items-start justify-between gap-2">
                <p className="text-lg font-bold text-naall-ink">{deal.city}</p>
                <p className="text-lg font-bold text-naall-navy">{formatMoney(deal.price)}</p>
              </div>
              <div className="mt-1 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-slate-600">
                    {deal.origin.city} - {deal.destination.city}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDealDate(deal.departDate)}{' '}
                    <span className="text-naall-gold">—</span> {formatDealDate(deal.returnDate)}
                  </p>
                </div>
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-naall-navy text-[10px] font-bold text-white"
                  title={deal.carrier.name}
                >
                  {deal.carrier.code}
                </span>
              </div>
              <p
                className={
                  deal.refundable
                    ? 'mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-naall-gold'
                    : 'mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500'
                }
              >
                <Luggage className="size-3.5" />
                {deal.refundable ? brand.holdAndFly : 'Non Refundable'}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
