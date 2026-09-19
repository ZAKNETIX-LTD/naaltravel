import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatDate, formatMoney } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { DeskBooking, RefundStatus } from '../types'
import { Badge, Field, PageHeader, inputClass, refundTone } from '../ui'

const statuses: RefundStatus[] = ['requested', 'refunded', 'voided']

type ListResponse = { rows: DeskBooking[]; total: number; page: number; pageSize: number }

export function RefundsPage() {
  const table = useTableState()
  const [status, setStatus] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'refunds', table.q, table.page, table.sort, table.dir, status],
    queryFn: () =>
      api<ListResponse>(
        `/api/admin/refunds${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          status,
        })}`,
      ),
  })

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader
        title="Refunds & voids"
        hint="Airline voids (same-day unused tickets) and passenger refunds. Mark the PNR, then settle the money."
      />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Search" className="xl:col-span-2">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Reference, PNR, name"
              className={inputClass}
            />
          </Field>
          <Field label="Status">
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All open & closed</option>
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'customerName',
            header: 'Passenger',
            sortable: true,
            render: (item) => (
              <div>
                <Link to={`/admin/bookings/${item.id}`} className="font-semibold text-naall-navy">
                  {item.customerName}
                </Link>
                <p className="text-xs text-slate-500">
                  {item.reference}
                  {item.pnr ? ` · ${item.pnr}` : ''}
                </p>
              </div>
            ),
          },
          {
            key: 'route',
            header: 'Trip',
            render: (item) => (
              <span>
                {item.route}
                <span className="block text-xs text-slate-500">{formatDate(item.departDate)}</span>
              </span>
            ),
          },
          {
            key: 'amountPaid',
            header: 'Paid in',
            render: (item) => formatMoney(item.amountPaid || item.amount),
          },
          {
            key: 'refundStatus',
            header: 'Refund',
            sortable: true,
            render: (item) => <Badge tone={refundTone(item.refundStatus)}>{item.refundStatus}</Badge>,
          },
        ]}
        rows={rows}
        total={query.data?.total ?? 0}
        page={table.page}
        pageSize={table.pageSize}
        sort={table.sort}
        dir={table.dir}
        loading={query.isFetching}
        error={query.isError ? (query.error as Error).message : undefined}
        empty="No refunds or voids yet. Open a booking to request one."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-refunds.csv',
            rows.map((item) => ({
              reference: item.reference,
              pnr: item.pnr,
              name: item.customerName,
              amount: item.amountPaid || item.amount,
              refund: item.refundStatus,
            })),
          )
        }
      />
    </div>
  )
}
