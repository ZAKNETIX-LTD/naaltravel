import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ActivityArea, RoutesBar } from '../charts'
import { api } from '../../lib/api'
import { formatMoney, formatWhen } from '../../lib/format'
import type { DeskLead } from '../types'
import { Badge, PageHeader, Panel, StatCard } from '../ui'

type OverviewResponse = {
  totals: {
    bookings: number
    confirmed: number
    failed: number
    revenue: number
    users: number
    unpaid: number
    queue: number
  }
  queue: {
    unpaid: number
    unticketed: number
    refund: number
    departing: number
    failed: number
    balance: number
  }
  activity: { label: string; key: string; count: number }[]
  routes: { route: string; count: number }[]
  unpaidLeads: DeskLead[]
}

export function OverviewPage() {
  const query = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => api<OverviewResponse>('/api/admin/overview'),
  })
  const data = query.data

  return (
    <div>
      <PageHeader
        title="Overview"
        hint={
          query.isFetching
            ? 'Refreshing live desk counts…'
            : `Live MySQL totals. Last load ${data ? formatWhen(new Date().toISOString()) : '—'}.`
        }
      />
      {query.isError ? (
        <p className="mb-4 text-sm text-red-600">{(query.error as Error).message}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Bookings"
          value={String(data?.totals.bookings ?? 0)}
          hint={`${data?.totals.confirmed ?? 0} confirmed · ${data?.totals.failed ?? 0} failed`}
        />
        <StatCard label="Revenue" value={formatMoney(data?.totals.revenue ?? 0)} hint="Confirmed and paid" />
        <StatCard label="Users" value={String(data?.totals.users ?? 0)} hint="Registered on the site" />
        <StatCard label="Unpaid / abandoned" value={String(data?.totals.unpaid ?? 0)} hint="Checkouts that still need a call" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Link to="/admin/queue" className="block">
          <StatCard
            label="Work queue"
            value={String(data?.totals.queue ?? 0)}
            hint={`${data?.queue.unpaid ?? 0} unpaid · ${data?.queue.unticketed ?? 0} unticketed`}
          />
        </Link>
        <Link to="/admin/queue?reason=refund" className="block">
          <StatCard label="Refunds waiting" value={String(data?.queue.refund ?? 0)} hint="Open refund requests" />
        </Link>
        <Link to="/admin/departures" className="block">
          <StatCard
            label="Departing soon"
            value={String(data?.queue.departing ?? 0)}
            hint={`${data?.queue.balance ?? 0} Hold & Fly balances due`}
          />
        </Link>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <ActivityArea data={data?.activity ?? []} />
        <RoutesBar data={data?.routes ?? []} />
      </div>

      <Panel className="mt-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-naall-navy">Unpaid checkouts</h2>
          <Link to="/admin/unpaid" className="text-sm font-semibold text-naall-blue">
            Open list
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-2 pr-4">Person</th>
                <th className="py-2 pr-4">Stage</th>
                <th className="py-2 pr-4">Detail</th>
                <th className="py-2">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(data?.unpaidLeads ?? []).length === 0 ? (
                <tr>
                  <td className="py-6 text-slate-500" colSpan={4}>
                    No unpaid checkouts yet. They appear when a visitor starts or completes checkout.
                  </td>
                </tr>
              ) : (
                (data?.unpaidLeads ?? []).map((lead) => (
                  <tr key={lead.id} className="border-t border-slate-100">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{lead.name}</p>
                      <p className="text-xs text-slate-500">{lead.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone="gold">{lead.stage}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{lead.detail}</td>
                    <td className="py-3">{lead.amount ? formatMoney(lead.amount) : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
