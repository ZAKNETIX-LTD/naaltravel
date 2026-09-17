import { Link, useParams } from 'react-router-dom'
import { CircleCheck } from 'lucide-react'
import { formatDate, formatMoney } from '../lib/format'
import { brand } from '../lib/brand'
import { useBookingStore } from '../store/bookingStore'

export function ConfirmationPage() {
  const { reference } = useParams()
  const booking = useBookingStore((state) =>
    state.bookings.find((item) => item.reference === reference),
  )

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="mb-4 text-slate-600">We could not find that booking on this device.</p>
        <Link to="/bookings" className="font-semibold text-naall-blue">
          View bookings
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
        <CircleCheck className="mx-auto mb-4 size-12 text-emerald-600" />
        <p className="text-sm font-semibold uppercase tracking-wide text-naall-gold">Booking confirmed</p>
        <h1 className="mt-2 text-2xl font-bold text-naall-navy sm:text-3xl">{booking.reference}</h1>
        <p className="mt-3 text-slate-600">
          {brand.shortName} has reserved this itinerary for {booking.passengers.length} passenger
          {booking.passengers.length > 1 ? 's' : ''}.
        </p>
        <div className="mt-6 rounded-2xl bg-naall-mist p-4 text-left text-sm text-slate-700">
          <p>
            {booking.search.from?.city} → {booking.search.to?.city}
          </p>
          <p>{formatDate(booking.search.departDate)}</p>
          {booking.holdAndFly ? (
            <p className="mt-2 text-sm font-semibold text-emerald-700">{brand.holdAndFly} deposit plan</p>
          ) : null}
          <p className="mt-2 font-bold text-naall-navy">{formatMoney(booking.total, booking.currency)}</p>
          <p className="mt-1">Sent to {booking.contactEmail}</p>
        </div>
        <Link
          to="/bookings"
          className="mt-6 inline-flex rounded-xl bg-naall-navy px-5 py-2.5 text-sm font-semibold text-white"
        >
          See my bookings
        </Link>
      </div>
    </div>
  )
}
