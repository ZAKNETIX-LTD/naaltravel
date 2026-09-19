import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatDate, formatMoney } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { BookingStatus, DeskBooking, PaymentStatus, RefundStatus } from '../types'
import { Badge, Field, PageHeader, bookingTone, inputClass, paymentTone, refundTone } from '../ui'

const statuses: BookingStatus[] = ['pending', 'confirmed', 'ticketed', 'cancelled', 'failed']
const payments: PaymentStatus[] = ['unpaid', 'paid', 'failed', 'abandoned']
const refunds: RefundStatus[] = ['none', 'requested', 'refunded', 'voided']

type ListResponse = { rows: DeskBooking[]; total: number; page: number; pageSize: number }

export function BookingsDeskPage() {
  const table = useTableState()
  const [status, setStatus] = useState('')
  const [payment, setPayment] = useState('')
  const [refund, setRefund] = useState('')
  const [airline, setAirline] = useState('')
  const [holdAndFly, setHoldAndFly] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'bookings', table.q, table.page, table.sort, table.dir, status, payment, refund, airline, holdAndFly, from, to],
    queryFn: () =>
      api<ListResponse>(
        `/api/admin/bookings${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          status,
          paymentStatus: payment,
          refundStatus: refund,
          airline,
          holdAndFly: holdAndFly ? 'true' : undefined,
          from,
          to,
        })}`,
      ),
  })

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader title="Bookings" hint="Search, ticket, collect payment, and sync flight bookings saved in MySQL." />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <Field label="Search" className="xl:col-span-2">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Reference, PNR, name, ticket, route"
              className={inputClass}
            />
          </Field>
          <Field label="Booking status">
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
          <Field label="Payment">
            <select
              value={payment}
              onChange={(event) => {
                setPayment(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              {payments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Refund">
            <select
              value={refund}
              onChange={(event) => {
                setRefund(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              {refunds.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Airline">
            <input
              value={airline}
              onChange={(event) => {
                setAirline(event.target.value)
                table.setPage(1)
              }}
              placeholder="QR, EK…"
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
        <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={holdAndFly}
            onChange={(event) => {
              setHoldAndFly(event.target.checked)
              table.setPage(1)
            }}
          />
          Hold & Fly only
        </label>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'customerName',
            header: 'Who',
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
                <p className="text-xs text-slate-500">{item.email}</p>
              </div>
            ),
          },
          {
            key: 'route',
            header: 'Trip',
            sortable: true,
            render: (item) => <p>{item.route}</p>,
          },
          {
            key: 'departDate',
            header: 'Dates',
            sortable: true,
            render: (item) => (
              <span className="text-slate-600">
                {formatDate(item.departDate)}
                {item.returnDate ? ` → ${formatDate(item.returnDate)}` : ''}
              </span>
            ),
          },
          {
            key: 'amount',
            header: 'Amount',
            sortable: true,
            render: (item) => (
              <div>
                <span className="font-medium">{formatMoney(item.amount)}</span>
                {item.balanceDue > 0 ? (
                  <p className="text-xs text-amber-700">due {formatMoney(item.balanceDue)}</p>
                ) : null}
              </div>
            ),
          },
          {
            key: 'paymentStatus',
            header: 'Paid',
            render: (item) => (
              <div className="flex flex-wrap gap-1">
                <Badge tone={paymentTone(item.paymentStatus)}>{item.paymentStatus}</Badge>
                {item.holdAndFly ? <Badge tone="gold">Hold</Badge> : null}
                {item.refundStatus !== 'none' ? (
                  <Badge tone={refundTone(item.refundStatus)}>{item.refundStatus}</Badge>
                ) : null}
              </div>
            ),
          },
          {
            key: 'status',
            header: 'Ticketed',
            sortable: true,
            render: (item) => <Badge tone={bookingTone(item.status)}>{item.status}</Badge>,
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
        empty="No bookings match those filters."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-bookings.csv',
            rows.map((item) => ({
              reference: item.reference,
              pnr: item.pnr,
              name: item.customerName,
              email: item.email,
              route: item.route,
              amount: item.amount,
              paid: item.amountPaid,
              balance: item.balanceDue,
              status: item.status,
              payment: item.paymentStatus,
              refund: item.refundStatus,
            })),
          )
        }
      />
    </div>
  )
}
