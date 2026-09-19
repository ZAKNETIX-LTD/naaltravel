import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatDate } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { DeskBooking } from '../types'
import { Badge, Field, PageHeader, bookingTone, inputClass, paymentTone } from '../ui'

function ymd(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function addDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return ymd(date)
}

type ListResponse = { rows: DeskBooking[]; total: number; page: number; pageSize: number; from: string; to: string }

export function DeparturesPage() {
  const table = useTableState({ sort: 'departDate', pageSize: 20 })
  const [from, setFrom] = useState(ymd(new Date()))
  const [to, setTo] = useState(addDays(7))

  const query = useQuery({
    queryKey: ['admin', 'departures', table.q, table.page, from, to],
    queryFn: () =>
      api<ListResponse>(
        `/api/admin/departures${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          from,
          to,
        })}`,
      ),
  })

  const rows = query.data?.rows ?? []
  const ticketed = useMemo(() => rows.filter((item) => (item.ticketNumbers || []).length > 0).length, [rows])

  return (
    <div>
      <PageHeader
        title="Departures"
        hint="Passenger list for upcoming travel. Use this as the daily flight desk manifest."
      />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Search" className="xl:col-span-2">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Name, PNR, route, airline"
              className={inputClass}
            />
          </Field>
          <Field label="From">
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            />
          </Field>
        </div>
      </FilterBar>
      <p className="mb-3 text-sm text-slate-600">
        {query.data?.total ?? 0} passengers in range · {ticketed} on this page already ticketed.
      </p>
      <DataTable
        columns={[
          {
            key: 'departDate',
            header: 'Departs',
            sortable: true,
            render: (item) => (
              <span className="font-medium">{formatDate(item.departDate)}</span>
            ),
          },
          {
            key: 'customerName',
            header: 'Passenger',
            render: (item) => (
              <div>
                <Link to={`/admin/bookings/${item.id}`} className="font-semibold text-naall-navy">
                  {item.customerName}
                </Link>
                <p className="text-xs text-slate-500">
                  {item.pnr || item.reference}
                  {item.airline ? ` · ${item.airline}` : ''}
                </p>
              </div>
            ),
          },
          {
            key: 'route',
            header: 'Route',
            render: (item) => <p>{item.route}</p>,
          },
          {
            key: 'ticketNumbers',
            header: 'Tickets',
            render: (item) =>
              (item.ticketNumbers || []).length ? (
                <span>{item.ticketNumbers.join(', ')}</span>
              ) : (
                <Badge tone="gold">Not issued</Badge>
              ),
          },
          {
            key: 'paymentStatus',
            header: 'Paid',
            render: (item) => <Badge tone={paymentTone(item.paymentStatus)}>{item.paymentStatus}</Badge>,
          },
          {
            key: 'status',
            header: 'PNR',
            render: (item) => <Badge tone={bookingTone(item.status)}>{item.status}</Badge>,
          },
        ]}
        rows={rows}
        total={query.data?.total ?? 0}
        page={table.page}
        pageSize={table.pageSize}
        sort={table.sort}
        dir="asc"
        loading={query.isFetching}
        error={query.isError ? (query.error as Error).message : undefined}
        empty="No departures in that window."
        onPage={table.setPage}
        onExport={() =>
          downloadCsv(
            'naall-departures.csv',
            rows.map((item) => ({
              depart: item.departDate,
              name: item.customerName,
              pnr: item.pnr,
              route: item.route,
              tickets: (item.ticketNumbers || []).join(' '),
              status: item.status,
              payment: item.paymentStatus,
            })),
          )
        }
      />
    </div>
  )
}
