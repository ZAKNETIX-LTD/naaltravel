import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { formatDate, formatMoney } from '../../lib/format'
import type { DeskBooking } from '../types'
import { Badge, PageHeader, Panel, bookingTone, paymentTone } from '../ui'

const reasons = [
  { id: '', label: 'All open' },
  { id: 'unpaid', label: 'Unpaid' },
  { id: 'unticketed', label: 'Unticketed' },
  { id: 'refund', label: 'Refunds' },
  { id: 'balance', label: 'Hold & Fly' },
  { id: 'departing', label: 'Departing' },
  { id: 'failed', label: 'Failed' },
] as const

const reasonCopy: Record<string, string> = {
  unpaid: 'Collect payment',
  unticketed: 'Issue tickets',
  refund: 'Process refund',
  balance: 'Collect balance',
  departing: 'Travel soon, no tickets',
  failed: 'Fix failed PNR',
}

type QueueResponse = {
  rows: DeskBooking[]
  total: number
  counts: Record<string, number>
}

export function QueuePage() {
  const [params, setParams] = useSearchParams()
  const reason = params.get('reason') || ''
  const query = useQuery({
    queryKey: ['admin', 'queue', reason],
    queryFn: () => api<QueueResponse>(`/api/admin/queue${qs({ reason })}`),
  })
  const counts = query.data?.counts ?? {}

  return (
    <div>
      <PageHeader
        title="Work queue"
        hint="Open PNRs that still need a desk action: payment, ticketing, refund, or a departure without tickets."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {reasons.map((item) => {
          const count = item.id ? counts[item.id] ?? 0 : query.data ? Object.values(counts).reduce((sum, n) => sum + n, 0) : 0
          const active = reason === item.id
          return (
            <button
              key={item.id || 'all'}
              type="button"
              className={`min-h-11 rounded-xl px-3 text-sm font-semibold ${
                active ? 'bg-naall-navy text-white' : 'bg-white text-naall-navy ring-1 ring-slate-200'
              }`}
              onClick={() => setParams(item.id ? { reason: item.id } : {})}
            >
              {item.label}
              <span className={`ml-2 text-xs ${active ? 'text-naall-gold-light' : 'text-slate-500'}`}>{count}</span>
            </button>
          )
        })}
      </div>
      <Panel className="overflow-hidden p-0 sm:p-0">
        {query.isError ? (
          <p className="px-4 py-8 text-center text-sm text-red-600">{(query.error as Error).message}</p>
        ) : (query.data?.rows ?? []).length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">Nothing in this queue. New website bookings land here until they are paid and ticketed.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[48rem] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">PNR</th>
                  <th className="px-4 py-3">Trip</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {(query.data?.rows ?? []).map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <Link to={`/admin/bookings/${item.id}`} className="font-semibold text-naall-navy">
                        {item.customerName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.reference}
                        {item.pnr ? ` · ${item.pnr}` : ' · no locator'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{item.route}</p>
                      <p className="text-xs text-slate-500">{formatDate(item.departDate)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="gold">{item.reason}</Badge>
                      <p className="mt-1 text-xs text-slate-500">{item.reason ? reasonCopy[item.reason] : ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{formatMoney(item.amount)}</p>
                      {item.balanceDue > 0 ? (
                        <p className="text-xs text-amber-700">Due {formatMoney(item.balanceDue)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={bookingTone(item.status)}>{item.status}</Badge>
                        <Badge tone={paymentTone(item.paymentStatus)}>{item.paymentStatus}</Badge>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
