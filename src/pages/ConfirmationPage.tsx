import { Link, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, qs } from '../lib/api'
import { brand } from '../lib/brand'
import { holdDeposit } from '../lib/pricing'
import { useBookingStore } from '../store/bookingStore'
import { BookingItineraryView, legsFromOffers } from '../components/booking/BookingItineraryView'
import type { ItineraryLegSnapshot } from '../lib/itinerarySnapshot'
import type { DeskBooking } from '../admin/types'

type DeskBookingWithItinerary = DeskBooking & {
  itinerary?: ItineraryLegSnapshot[]
  paymentRef?: string
}

export function ConfirmationPage() {
  const { reference } = useParams()
  const location = useLocation()
  const paidState =
    (location.state as {
      paid?: boolean
      emailSent?: boolean
      holdAndFly?: boolean
      pnr?: string
      paymentRef?: string
      ticketNumbers?: string[]
    } | null) || {}
  const local = useBookingStore((state) => state.bookings.find((item) => item.reference === reference))
  // Always load desk row so airline PNR / Paystack ref are not lost when local cart exists.
  const remote = useQuery({
    queryKey: ['public', 'booking', reference],
    queryFn: () => api<{ booking: DeskBookingWithItinerary }>(`/api/bookings/lookup${qs({ reference })}`),
    enabled: Boolean(reference),
    retry: false,
  })
  const desk = remote.data?.booking
  const holdAndFly = paidState.holdAndFly ?? local?.holdAndFly ?? Boolean(desk?.holdAndFly)
  const airlinePnr = String(desk?.pnr || paidState.pnr || local?.pnr || '').trim()
  const paymentRef = desk?.paymentRef || paidState.paymentRef || ''
  const ticketNumbers = desk?.ticketNumbers?.length
    ? desk.ticketNumbers
    : paidState.ticketNumbers || local?.ticketNumbers || []

  if (remote.isLoading && !local && !desk) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 size-10 animate-spin rounded-full border-2 border-naall-navy border-t-transparent" />
        <p className="text-slate-600">Looking up that booking…</p>
      </div>
    )
  }

  if (!local && !desk && !remote.isLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="mb-4 text-slate-600">We could not find that booking.</p>
        <Link to="/bookings" className="font-semibold text-naall-blue">
          View bookings
        </Link>
      </div>
    )
  }

  const currency = local?.currency || desk?.currency || brand.currency
  const fareTotal = local?.total ?? desk?.fareTotal ?? desk?.amount ?? 0
  const amountPaid = desk
    ? desk.amountPaid ?? fareTotal
    : holdAndFly
      ? holdDeposit(fareTotal, brand.holdDepositPercent)
      : fareTotal
  const balanceDue = desk
    ? desk.balanceDue ?? Math.max(0, fareTotal - amountPaid)
    : holdAndFly
      ? Math.max(0, fareTotal - amountPaid)
      : 0

  const legs: ItineraryLegSnapshot[] =
    (desk?.itinerary && desk.itinerary.length ? desk.itinerary : null) ||
    (local ? legsFromOffers(local.outbound, local.inbound) : []) ||
    []

  const fallbackLegs: ItineraryLegSnapshot[] =
    legs.length > 0
      ? legs
      : [
          {
            direction: 'outbound',
            from: local?.search.from?.code || desk?.origin || '—',
            to: local?.search.to?.code || desk?.destination || '—',
            fromCity: local?.search.from?.city || desk?.route?.split('→')[0]?.trim(),
            toCity: local?.search.to?.city || desk?.route?.split('→')[1]?.trim(),
            departAt: local?.search.departDate || desk?.departDate || '',
            arriveAt: '',
            flightNumber: local?.outbound.flightNumber || '',
            airlineCode: local?.outbound.airline.code || '',
            airlineName: local?.outbound.airline.name || desk?.airline || '',
            cabin: local?.search.cabin || desk?.cabin || 'economy',
          },
          ...(local?.search.returnDate || desk?.returnDate
            ? [
                {
                  direction: 'return' as const,
                  from: local?.search.to?.code || desk?.destination || '—',
                  to: local?.search.from?.code || desk?.origin || '—',
                  fromCity: local?.search.to?.city,
                  toCity: local?.search.from?.city,
                  departAt: local?.search.returnDate || desk?.returnDate || '',
                  arriveAt: '',
                  flightNumber: local?.inbound?.flightNumber || '',
                  airlineCode: local?.inbound?.airline.code || local?.outbound.airline.code || '',
                  airlineName: local?.inbound?.airline.name || desk?.airline || '',
                  cabin: local?.search.cabin || desk?.cabin || 'economy',
                },
              ]
            : []),
        ]

  const customerName = local
    ? `${local.passengers[0]?.firstName || ''} ${local.passengers[0]?.lastName || ''}`.trim() || 'Guest'
    : desk?.customerName || 'Guest'

  return (
    <div className="bg-[#eef1f6] px-3 py-8 sm:px-4 sm:py-12">
      <BookingItineraryView
        reference={local?.reference || desk?.reference || reference || ''}
        customerName={customerName}
        email={local?.contactEmail || desk?.email}
        emailSent={paidState.emailSent}
        holdAndFly={holdAndFly}
        pnr={airlinePnr}
        ticketNumbers={ticketNumbers}
        airline={local?.outbound.airline.name || desk?.airline}
        cabin={local?.search.cabin || desk?.cabin}
        fareTotal={fareTotal}
        amountPaid={amountPaid}
        balanceDue={balanceDue}
        currency={currency}
        paymentRef={paymentRef}
        passengers={
          local?.passengers ||
          desk?.passengers ||
          [{ firstName: customerName.split(' ')[0], lastName: customerName.split(' ').slice(1).join(' '), type: 'adult' }]
        }
        legs={fallbackLegs}
        outbound={local?.outbound}
        inbound={local?.inbound}
      />
    </div>
  )
}
