import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, formatMoney } from '../lib/format'
import { useBookingStore } from '../store/bookingStore'

export function BookingsPage() {
  const bookings = useBookingStore((state) => state.bookings)
  const [reference, setReference] = useState('')
  const [firstName, setFirstName] = useState('')
  const [usePnr, setUsePnr] = useState(false)
  const [query, setQuery] = useState<{ reference: string; firstName: string } | null>(null)

  const lookup = useMemo(() => {
    if (!query) return null
    return bookings.find((booking) => {
      const refMatch = booking.reference.toLowerCase() === query.reference.trim().toLowerCase()
      if (!refMatch) return false
      if (!query.firstName.trim()) return true
      return booking.passengers.some((passenger) =>
        passenger.firstName.toLowerCase().includes(query.firstName.trim().toLowerCase()),
      )
    })
  }, [bookings, query])

  function onLookup(event: FormEvent) {
    event.preventDefault()
    setQuery({ reference, firstName })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-bold text-naall-navy sm:text-3xl">My Bookings</h1>
      <p className="mt-2 text-slate-600">View, track and manage bookings saved on this device.</p>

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
        <button type="submit" className="mt-4 rounded-xl bg-naall-navy px-5 py-2.5 text-sm font-bold text-white">
          Continue
        </button>
        {query && !lookup ? (
          <p className="mt-3 text-sm text-red-600">No booking matched that reference on this device.</p>
        ) : null}
        {lookup ? (
          <p className="mt-3 text-sm text-naall-navy">
            Found {lookup.reference}.{' '}
            <Link to={`/confirmation/${lookup.reference}`} className="font-semibold underline">
              Open confirmation
            </Link>
          </p>
        ) : null}
      </form>

      <h2 className="mt-10 mb-4 text-xl font-bold text-naall-navy">Trips on this device</h2>
      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="mb-3 text-slate-600">No trips saved yet.</p>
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
                  {booking.holdAndFly ? (
                    <p className="mt-1 text-xs font-semibold text-emerald-700">Hold & Fly deposit</p>
                  ) : null}
                </div>
                <p className="font-bold text-naall-navy">{formatMoney(booking.total, booking.currency)}</p>
              </div>
              <Link
                to={`/confirmation/${booking.reference}`}
                className="mt-3 inline-block text-sm font-semibold text-naall-blue"
              >
                View confirmation
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
