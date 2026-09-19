import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, qs } from '../../lib/api'
import { formatMoney } from '../../lib/format'
import { ActivityArea, RoutesBar, SlicePie } from '../charts'
import { Field, PageHeader, StatCard, inputClass } from '../ui'

function ymd(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return ymd(date)
}

type ReportResponse = {
  from: string
  to: string
  totals: {
    bookings: number
    ticketed: number
    cancelled: number
    paid: number
    revenue: number
    unpaidAmount: number
    averageFare: number
  }
  byDay: { label: string; count: number }[]
  routes: { route: string; count: number }[]
  airlines: { key: string; count: number }[]
  statuses: { key: string; count: number }[]
}

export function ReportsPage() {
  const [from, setFrom] = useState(daysAgo(30))
  const [to, setTo] = useState(ymd(new Date()))
  const query = useQuery({
    queryKey: ['admin', 'reports', from, to],
    queryFn: () => api<ReportResponse>(`/api/admin/reports${qs({ from, to })}`),
  })
  const totals = query.data?.totals

  return (
    <div>
      <PageHeader
        title="Sales reports"
        hint="Bookings created in the selected window. Revenue is money actually marked received on the PNR."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 sm:max-w-md">
        <Field label="From">
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={inputClass} />
        </Field>
        <Field label="To">
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={inputClass} />
        </Field>
      </div>
      {query.isError ? <p className="mb-4 text-sm text-red-600">{(query.error as Error).message}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings" value={String(totals?.bookings ?? 0)} hint={`${totals?.ticketed ?? 0} ticketed · ${totals?.cancelled ?? 0} cancelled`} />
        <StatCard label="Collected" value={formatMoney(totals?.revenue ?? 0)} hint={`${totals?.paid ?? 0} paid PNRs`} />
        <StatCard label="Outstanding" value={formatMoney(totals?.unpaidAmount ?? 0)} hint="Hold & Fly and unpaid fares" />
        <StatCard label="Average fare" value={formatMoney(totals?.averageFare ?? 0)} hint="Among paid bookings" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <ActivityArea data={query.data?.byDay ?? []} title="Bookings by day" />
        <RoutesBar data={query.data?.routes ?? []} title="Top routes" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SlicePie title="Airlines" data={query.data?.airlines ?? []} />
        <SlicePie title="PNR status" data={query.data?.statuses ?? []} />
      </div>
    </div>
  )
}
