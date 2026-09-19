import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { formatDate, formatMoney, formatWhen } from '../../lib/format'
import { useFlash } from '../flash'
import type { DeskBooking, DeskRemark } from '../types'
import {
  Badge,
  Field,
  PageHeader,
  Panel,
  btnGhost,
  btnPrimary,
  inputClass,
  bookingTone,
  paymentTone,
  refundTone,
} from '../ui'

type BookingResponse = { booking: DeskBooking; remarks: DeskRemark[] }

export function BookingDetailPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)
  const [tickets, setTickets] = useState('')
  const [emailPassenger, setEmailPassenger] = useState(true)
  const [gds, setGds] = useState(true)
  const [error, setError] = useState('')
  const [pnr, setPnr] = useState('')
  const [airline, setAirline] = useState('')
  const [orderId, setOrderId] = useState('')
  const [notes, setNotes] = useState('')
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('bank')
  const [payRef, setPayRef] = useState('')
  const [refundNote, setRefundNote] = useState('')
  const [remark, setRemark] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'booking', id],
    queryFn: () => api<BookingResponse>(`/api/admin/bookings/${id}`),
    enabled: Boolean(id),
  })
  const booking = query.data?.booking
  const remarks = query.data?.remarks ?? []

  useEffect(() => {
    if (!booking) return
    setPnr(booking.pnr || '')
    setAirline(booking.airline || '')
    setOrderId(booking.orderId || '')
    setNotes(booking.notes || '')
    const due = booking.balanceDue > 0 ? booking.balanceDue : booking.amount
    setPayAmount(String(due || ''))
  }, [booking?.id, booking?.amountPaid, booking?.balanceDue, booking?.pnr, booking?.airline, booking?.orderId, booking?.notes])

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: ['admin'] })
  }

  const issue = useMutation({
    mutationFn: (automatic: boolean) =>
      api<{ booking: DeskBooking; msg?: string }>(`/api/admin/bookings/${id}/issue`, {
        method: 'POST',
        body: JSON.stringify({
          automatic,
          tickets: tickets.split(','),
          emailPassenger,
        }),
      }),
    onSuccess: () => {
      setError('')
      setFlash('Tickets saved.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const cancel = useMutation({
    mutationFn: () =>
      api(`/api/admin/bookings/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ gds, emailPassenger }),
      }),
    onSuccess: () => {
      setFlash('Booking marked cancelled.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const sync = useMutation({
    mutationFn: () => api(`/api/admin/bookings/${id}/sync`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => {
      setFlash('Synced.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const resend = useMutation({
    mutationFn: () => api<{ msg?: string }>(`/api/admin/bookings/${id}/resend`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: (data) => {
      setFlash(data.msg || 'Email queued.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const saveLocator = useMutation({
    mutationFn: () =>
      api(`/api/admin/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ pnr, airline, orderId, notes }),
      }),
    onSuccess: () => {
      setFlash('Locator saved.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const pay = useMutation({
    mutationFn: () =>
      api(`/api/admin/bookings/${id}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(payAmount),
          method: payMethod,
          reference: payRef,
        }),
      }),
    onSuccess: () => {
      setFlash('Payment recorded.')
      setPayRef('')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const refund = useMutation({
    mutationFn: (action: 'request' | 'refund' | 'void') =>
      api(`/api/admin/bookings/${id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ action, note: refundNote }),
      }),
    onSuccess: (_, action) => {
      setFlash(action === 'void' ? 'Marked voided.' : action === 'refund' ? 'Refund completed.' : 'Refund requested.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  const addRemark = useMutation({
    mutationFn: () =>
      api(`/api/admin/bookings/${id}/remarks`, {
        method: 'POST',
        body: JSON.stringify({ message: remark }),
      }),
    onSuccess: () => {
      setRemark('')
      setFlash('Remark added.')
      invalidate()
    },
    onError: (err: Error) => setError(err.message),
  })

  if (query.isLoading) {
    return (
      <div>
        <PageHeader title="Booking" hint="Loading record…" />
      </div>
    )
  }

  if (query.isError || !booking) {
    return (
      <div>
        <PageHeader
          title="Not found"
          hint={query.error instanceof ApiError ? query.error.message : 'That record is not on this desk.'}
        />
        <Link to="/admin/bookings" className="text-sm font-semibold text-naall-blue">
          Back to list
        </Link>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={booking.reference}
        hint={`${booking.customerName} · ${booking.route}`}
        actions={
          <Link to="/admin/bookings" className={btnGhost}>
            Back
          </Link>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">PNR details</h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Passengers</dt>
                <dd className="font-medium">
                  {(booking.passengers || []).map((person) => `${person.firstName} ${person.lastName}`).join(', ') || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Contact</dt>
                <dd>
                  {booking.email}
                  <br />
                  {booking.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Route</dt>
                <dd className="font-medium">{booking.route}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Dates</dt>
                <dd>
                  {formatDate(booking.departDate)}
                  {booking.returnDate ? ` → ${formatDate(booking.returnDate)}` : ''}
                </dd>
              </div>
              {booking.cabin ? (
                <div>
                  <dt className="text-xs text-slate-500">Cabin</dt>
                  <dd>{booking.cabin}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-slate-500">Fare</dt>
                <dd className="font-semibold">{formatMoney(booking.fareTotal || booking.amount)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Collected</dt>
                <dd>
                  {formatMoney(booking.amountPaid)}
                  {booking.balanceDue > 0 ? (
                    <span className="ml-2 text-amber-700">due {formatMoney(booking.balanceDue)}</span>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Payment reference</dt>
                <dd>{booking.paymentRef || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Tickets</dt>
                <dd>{(booking.ticketNumbers || []).join(', ') || 'Not issued'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="flex flex-wrap gap-2">
                  <Badge tone={bookingTone(booking.status)}>{booking.status}</Badge>
                  <Badge tone={paymentTone(booking.paymentStatus)}>{booking.paymentStatus}</Badge>
                  {booking.holdAndFly ? <Badge tone="gold">Hold & Fly</Badge> : null}
                  {booking.refundStatus !== 'none' ? (
                    <Badge tone={refundTone(booking.refundStatus)}>{booking.refundStatus}</Badge>
                  ) : null}
                </dd>
              </div>
            </dl>
          </Panel>
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Locator</h2>
            <p className="mt-1 text-xs text-slate-500">Airline PNR and Amadeus order id are staff-entered until live issuance is on.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Airline PNR">
                <input value={pnr} onChange={(event) => setPnr(event.target.value)} className={inputClass} />
              </Field>
              <Field label="Airline">
                <input value={airline} onChange={(event) => setAirline(event.target.value)} className={inputClass} />
              </Field>
              <Field label="Order / GDS id">
                <input value={orderId} onChange={(event) => setOrderId(event.target.value)} className={inputClass} />
              </Field>
              <Field label="Desk notes">
                <input value={notes} onChange={(event) => setNotes(event.target.value)} className={inputClass} />
              </Field>
            </div>
            <button type="button" className={`${btnPrimary} mt-3`} onClick={() => saveLocator.mutate()}>
              Save locator
            </button>
          </Panel>
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Remarks</h2>
            <div className="mt-3 flex gap-2">
              <input
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
                placeholder="OSI, payment chase, document note…"
                className={inputClass}
              />
              <button type="button" className={btnPrimary} onClick={() => addRemark.mutate()} disabled={!remark.trim()}>
                Add
              </button>
            </div>
            <ul className="mt-4 space-y-3">
              {remarks.length === 0 ? (
                <li className="text-sm text-slate-500">No remarks yet.</li>
              ) : (
                remarks.map((item) => (
                  <li key={item.id} className="border-t border-slate-100 pt-3 text-sm">
                    <p className="text-xs text-slate-500">
                      {formatWhen(item.createdAt)} · {item.actor} · {item.kind}
                    </p>
                    <p className="mt-1 text-slate-700">{item.message}</p>
                  </li>
                ))
              )}
            </ul>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Record payment</h2>
            <p className="mt-1 text-xs text-slate-500">Use this for bank transfer, POS, or cash until Paystack webhooks are live.</p>
            <div className="mt-3 grid gap-3">
              <Field label="Amount">
                <input
                  type="number"
                  min={0}
                  value={payAmount}
                  onChange={(event) => setPayAmount(event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Method">
                <select value={payMethod} onChange={(event) => setPayMethod(event.target.value)} className={inputClass}>
                  <option value="bank">Bank transfer</option>
                  <option value="pos">POS</option>
                  <option value="cash">Cash</option>
                  <option value="paystack">Paystack</option>
                </select>
              </Field>
              <Field label="Bank / Paystack reference">
                <input value={payRef} onChange={(event) => setPayRef(event.target.value)} className={inputClass} />
              </Field>
            </div>
            <button type="button" className={`${btnPrimary} mt-3`} onClick={() => pay.mutate()}>
              Post payment
            </button>
          </Panel>
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Issue ticket</h2>
            <p className="mt-1 text-xs text-slate-500">
              Automatic GDS issuance is not live on this Amadeus desk. Staff can still store ticket numbers.
            </p>
            <Field label="Ticket numbers" className="mt-3">
              <input
                value={tickets}
                onChange={(event) => setTickets(event.target.value)}
                placeholder="125-2478193041, …"
                className={inputClass}
              />
            </Field>
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={emailPassenger} onChange={(event) => setEmailPassenger(event.target.checked)} />
              Send e-ticket email
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} onClick={() => issue.mutate(true)}>
                Issue automatically
              </button>
              <button type="button" className={btnPrimary} onClick={() => issue.mutate(false)}>
                Save ticket numbers
              </button>
            </div>
          </Panel>
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Refund / void</h2>
            <p className="mt-1 text-xs text-slate-500">Void unused same-day tickets. Refund after airline approval.</p>
            <Field label="Note" className="mt-3">
              <input value={refundNote} onChange={(event) => setRefundNote(event.target.value)} className={inputClass} />
            </Field>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} onClick={() => refund.mutate('request')}>
                Request
              </button>
              <button type="button" className={btnGhost} onClick={() => refund.mutate('void')}>
                Void
              </button>
              <button type="button" className={btnPrimary} onClick={() => refund.mutate('refund')}>
                Complete refund
              </button>
            </div>
          </Panel>
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Cancel</h2>
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={gds} onChange={(event) => setGds(event.target.checked)} />
              Cancel with airline/GDS as well as NAALL records
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={emailPassenger} onChange={(event) => setEmailPassenger(event.target.checked)} />
              Email the passenger
            </label>
            <button
              type="button"
              className="mt-3 min-h-11 rounded-xl border border-red-200 px-4 text-sm font-semibold text-red-700"
              onClick={() => cancel.mutate()}
            >
              Cancel booking
            </button>
          </Panel>
          <Panel>
            <h2 className="text-sm font-bold text-naall-navy">Sync & email</h2>
            <p className="mt-1 text-xs text-slate-500">Last synced {formatWhen(booking.lastSyncedAt)}.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} onClick={() => sync.mutate()}>
                Sync from GDS
              </button>
              <button type="button" className={btnPrimary} onClick={() => resend.mutate()}>
                Resend email
              </button>
            </div>
          </Panel>
        </div>
      </div>
      {error ? <p className="mt-4 text-sm font-medium text-amber-800">{error}</p> : null}
    </div>
  )
}
