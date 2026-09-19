import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError, qs } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import { useBookingStore } from '../store/bookingStore'
import type { DeskBooking } from '../admin/types'

export function BookingsPage() {
  const bookings = useBookingStore((state) => state.bookings)
  const [reference, setReference] = useState('')
  const [firstName, setFirstName] = useState('')
  const [usePnr, setUsePnr] = useState(false)
  const [lookup, setLookup] = useState<DeskBooking | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onLookup(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError('')
    setLookup(null)
    try {
      const data = await api<{ booking: DeskBooking }>(
        `/api/bookings/lookup${qs({ reference, firstName })}`,
      )
      setLookup(data.booking)
    } catch (err) {
      const local = bookings.find((booking) => {
        const refMatch = booking.reference.toLowerCase() === reference.trim().toLowerCase()
        if (!refMatch) return false
        if (!firstName.trim()) return true
        return booking.passengers.some((passenger) =>
          passenger.firstName.toLowerCase().includes(firstName.trim().toLowerCase()),
        )
      })
      if (local) {
        setLookup({
          id: local.reference,
          reference: local.reference,
          pnr: '',
          kind: 'flight',
          status: 'confirmed',
          paymentStatus: 'unpaid',
          customerName: `${local.passengers[0]?.firstName ?? ''} ${local.passengers[0]?.lastName ?? ''}`.trim(),
          email: local.contactEmail,
          phone: local.contactPhone,
          route: `${local.search.from?.city} → ${local.search.to?.city}`,
          origin: local.search.from?.code ?? '',
          destination: local.search.to?.code ?? '',
          departDate: local.search.departDate,
          returnDate: local.search.returnDate || '',
          cabin: local.search.cabin,
          amount: local.total,
          paymentRef: '',
          airline: local.outbound.airline.name,
          orderId: '',
          ticketNumbers: [],
          hotelName: '',
          passengers: local.passengers.map((person) => ({
            firstName: person.firstName,
            lastName: person.lastName,
            type: person.type,
          })),
          createdAt: local.createdAt,
          lastSyncedAt: local.createdAt,
          notes: '',
          holdAndFly: Boolean(local.holdAndFly),
          fareTotal: local.total,
          amountPaid: 0,
          balanceDue: local.total,
          refundStatus: 'none',
        })
      } else {
        setError(err instanceof ApiError ? err.message : 'No booking matched that reference.')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-naall-navy sm:text-3xl">My Bookings</h1>
      <p className="mt-2 text-slate-600">Look up a NAALL reservation by reference or airline PNR.</p>

      <form onSubmit={onLookup} className="mt-8 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-600">
            {usePnr ? 'Airline PNR / NAALL reference' : 'Booking reference number'}
            <input
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
              required
            />
          </label>
          <label className="text-sm font-medium text-slate-600">
            First name
            <input
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
            />
          </label>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={usePnr} onChange={(event) => setUsePnr(event.target.checked)} />
          I'll use the airline PNR
        </label>
        <button
          type="submit"
          disabled={pending}
          className="mt-4 rounded-xl bg-naall-navy px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {pending ? 'Searching…' : 'Continue'}
        </button>
        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        {lookup ? (
          <p className="mt-3 text-sm text-naall-navy">
            Found {lookup.reference} · {lookup.route}.{' '}
            <Link to={`/confirmation/${lookup.reference}`} className="font-semibold underline">
              Open confirmation
            </Link>
          </p>
        ) : null}
      </form>

      <h2 className="mt-10 mb-4 text-xl font-bold text-naall-navy">Trips on this device</h2>
      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="mb-3 text-slate-600">No trips saved on this browser yet.</p>
          <Link to="/" className="font-semibold text-naall-blue">
            Search flights
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li key={booking.reference} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-bold text-naall-gold">{booking.reference}</p>
                  <p className="text-lg font-bold text-naall-ink">
                    {booking.search.from?.city} → {booking.search.to?.city}
                  </p>
                  <p className="text-sm text-slate-500">{formatDate(booking.search.departDate)}</p>
                </div>
                <p className="font-semibold text-naall-navy">{formatMoney(booking.total, booking.currency)}</p>
              </div>
              <Link to={`/confirmation/${booking.reference}`} className="mt-3 inline-block text-sm font-semibold text-naall-blue">
                Open confirmation
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
