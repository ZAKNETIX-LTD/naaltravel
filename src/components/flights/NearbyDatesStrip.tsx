import { useMemo, useState } from 'react'
import { formatMoney } from '../../lib/format'
import type { NearbyDatePrice, NearbyDatesResult, NearbyMatrixCell } from '../../lib/flightApi'

type Props = {
  data: NearbyDatesResult | null
  loading?: boolean
  switching?: boolean
  onSelectOneWay: (item: NearbyDatePrice) => void
  onSelectRoundTrip: (cell: NearbyMatrixCell) => void
}

function formatShort(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function NearbyDatesStrip({ data, loading, switching, onSelectOneWay, onSelectRoundTrip }: Props) {
  const [open, setOpen] = useState(false)
  const teaser = useMemo(() => {
    if (!data) return null
    if (data.mode === 'matrix') {
      const priced = (data.cells || []).filter((cell) => cell.available && cell.minPrice != null)
      if (!priced.length) return loading ? 'Checking nearby dates…' : null
      const cheapest = Math.min(...priced.map((cell) => cell.minPrice as number))
      return `From ${formatMoney(cheapest, priced[0].currency)} on nearby dates`
    }
    const priced = (data.dates || []).filter((item) => item.available && item.minPrice != null)
    if (!priced.length) return loading ? 'Checking nearby dates…' : null
    const cheapest = Math.min(...priced.map((item) => item.minPrice as number))
    return `From ${formatMoney(cheapest, priced[0].currency)} on nearby dates`
  }, [data, loading])

  if (!data || (data.mode === 'list' && !data.dates.length && !loading)) return null
  if (data.mode === 'matrix' && !(data.cells || []).length && !loading) return null

  return (
    <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-naall-navy">Compare nearby dates</p>
          <p className="text-xs text-slate-500">
            {teaser ? (
              <span>
                <span className="font-semibold text-naall-gold">{teaser.replace(' on nearby dates', '')}</span>
                <span> on other days around this search</span>
              </span>
            ) : loading ? (
              'Checking nearby dates…'
            ) : (
              'See if a nearby day is kinder on the fare.'
            )}
          </p>
        </div>
        <button type="button" className="text-sm font-semibold text-naall-blue" onClick={() => setOpen((value) => !value)}>
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      {open ? (
        <div className={`mt-3 overflow-x-auto ${switching ? 'opacity-60' : ''}`}>
          {data.mode === 'matrix' ? (
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-slate-500">Depart \ Return</th>
                  {(data.returns || []).map((iso) => (
                    <th key={iso} className="p-2 font-semibold text-naall-navy">
                      {formatShort(iso)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data.departures || []).map((dep) => (
                  <tr key={dep} className="border-t border-slate-100">
                    <th className="p-2 font-semibold text-naall-navy">{formatShort(dep)}</th>
                    {(data.returns || []).map((ret) => {
                      const cell = (data.cells || []).find((item) => item.departureDate === dep && item.returnDate === ret)
                      if (!cell) return <td key={ret} className="p-2 text-slate-300">—</td>
                      return (
                        <td key={ret} className="p-1">
                          <button
                            type="button"
                            disabled={!cell.available}
                            onClick={() => cell.available && onSelectRoundTrip(cell)}
                            className={`min-h-10 w-full rounded-lg px-2 py-1 text-[11px] font-semibold ${
                              cell.selected
                                ? 'bg-naall-navy text-white'
                                : cell.available
                                  ? 'bg-slate-50 text-naall-navy hover:bg-naall-mist'
                                  : 'cursor-not-allowed text-slate-300'
                            }`}
                          >
                            {cell.minPrice != null ? formatMoney(cell.minPrice, cell.currency) : loading ? '…' : '—'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex gap-2">
              {data.dates.map((item) => (
                <button
                  key={item.date}
                  type="button"
                  disabled={!item.available && !item.selected}
                  onClick={() => item.available && onSelectOneWay(item)}
                  className={`min-w-[5.5rem] rounded-xl px-3 py-2 text-left ${
                    item.selected
                      ? 'bg-naall-navy text-white'
                      : 'bg-slate-50 text-naall-navy ring-1 ring-slate-200'
                  }`}
                >
                  <p className="text-[11px] font-semibold">{formatShort(item.date)}</p>
                  <p className="mt-1 text-xs font-bold">
                    {item.minPrice != null ? formatMoney(item.minPrice, item.currency) : loading ? '…' : '—'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
