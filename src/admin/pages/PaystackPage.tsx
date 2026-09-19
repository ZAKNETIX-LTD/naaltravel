import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { SlicePie } from '../charts'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatMoney, formatWhen } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { DeskPayment, PaystackStatus } from '../types'
import { Badge, Field, PageHeader, StatCard, inputClass } from '../ui'

const statuses: PaystackStatus[] = ['success', 'abandoned', 'failed']

type Response = {
  rows: DeskPayment[]
  total: number
  summary: { volume: number; success: number; abandoned: number; failed: number }
}

export function PaystackPage() {
  const table = useTableState()
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'payments', table.q, table.page, table.sort, table.dir, status, from, to],
    queryFn: () =>
      api<Response>(
        `/api/admin/payments${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          status,
          from,
          to,
        })}`,
      ),
  })

  const summary = query.data?.summary
  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader
        title="Paystack"
        hint="Live settlement rows. Empty until a Paystack charge is recorded against a booking."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Successful volume" value={formatMoney(summary?.volume ?? 0)} />
        <StatCard label="Successful" value={String(summary?.success ?? 0)} />
        <StatCard label="Abandoned" value={String(summary?.abandoned ?? 0)} />
        <StatCard label="Failed" value={String(summary?.failed ?? 0)} />
      </div>
      <div className="mt-4">
        <SlicePie
          title="Payment outcomes"
          data={[
            { key: 'success', count: summary?.success ?? 0 },
            { key: 'abandoned', count: summary?.abandoned ?? 0 },
            { key: 'failed', count: summary?.failed ?? 0 },
          ]}
        />
      </div>
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Search">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Reference or email"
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
              <option value="">All</option>
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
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
      <DataTable
        columns={[
          { key: 'reference', header: 'Reference', sortable: true },
          { key: 'email', header: 'Email', sortable: true },
          {
            key: 'amount',
            header: 'Amount',
            sortable: true,
            render: (item) => formatMoney(item.amount),
          },
          {
            key: 'status',
            header: 'Status',
            render: (item) => (
              <Badge tone={item.status === 'success' ? 'green' : item.status === 'failed' ? 'red' : 'gold'}>
                {item.status}
              </Badge>
            ),
          },
          {
            key: 'bookingId',
            header: 'NAALL booking',
            render: (item) =>
              item.bookingId ? (
                <Link to={`/admin/bookings/${item.bookingId}`} className="font-semibold text-naall-blue">
                  Open
                </Link>
              ) : (
                <span className="text-amber-800">Not attached</span>
              ),
          },
          {
            key: 'createdAt',
            header: 'When',
            sortable: true,
            render: (item) => formatWhen(item.createdAt),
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
        empty="No transactions in this window."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-paystack.csv',
            rows.map((item) => ({
              reference: item.reference,
              email: item.email,
              amount: item.amount,
              status: item.status,
              bookingId: item.bookingId,
            })),
          )
        }
      />
    </div>
  )
}
