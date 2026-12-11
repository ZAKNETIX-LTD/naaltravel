import { formatMoney } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { SortKey } from '../../lib/flightFilters'

type FareSortBarProps = {
  sort: SortKey
  onChange: (sort: SortKey) => void
  cheapest?: number | null
  fastest?: number | null
  recommended?: number | null
  currency?: string
  count: number
}   
// jj

const tabs: { id: SortKey; label: string }[] = [
  { id: 'cheapest', label: 'Best value' },
  { id: 'fastest', label: 'Shortest flying time' },
  { id: 'recommended', label: 'Balanced pick' },
]

export function FareSortBar({ sort, onChange, cheapest, fastest, recommended, currency, count }: FareSortBarProps) {
  const price: Record<SortKey, number | null | undefined> = {
    cheapest,
    fastest,
    recommended,
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5">
        <p className="text-sm font-semibold text-naall-navy">
          {count} itinerar{count === 1 ? 'y' : 'ies'}
        </p>
      </div>
      <div className="grid sm:grid-cols-3">
        {tabs.map((tab, index) => {
          const active = sort === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                'px-4 py-3 text-left',
                index > 0 ? 'border-t border-slate-100 sm:border-t-0 sm:border-l' : '',
                active ? 'bg-[#eef3fb]' : 'bg-white hover:bg-slate-50',
              )}
            >
              <p className={cn('text-xs font-medium', active ? 'text-naall-navy' : 'text-slate-500')}>{tab.label}</p>
              <p className={cn('mt-1 text-sm font-bold', active ? 'text-naall-navy' : 'text-naall-ink')}>
                {price[tab.id] != null ? formatMoney(price[tab.id] as number, currency) : '—'}
              </p>
            </button>
          )
        })}
      </div>
    </div>
  )
}
