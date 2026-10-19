import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Paperclip, Plane } from 'lucide-react'
import { brand } from '../../lib/brand'
import { cabinLabel, formatDate, formatMoney, formatTime } from '../../lib/format'
import type { ItineraryLegSnapshot } from '../../lib/itinerarySnapshot'
import type { CabinClass, FlightOffer, PassengerDetails } from '../../types/flight'

export type BookingItineraryViewProps = {
  reference: string
  customerName: string
  email?: string
  emailSent?: boolean
  holdAndFly?: boolean
  airline?: string
  cabin?: string
  fareTotal: number
  amountPaid: number
  balanceDue?: number
  currency: string
  paymentRef?: string
  passengers: Array<Pick<PassengerDetails, 'firstName' | 'lastName' | 'type'> | { firstName?: string; lastName?: string; type?: string }>
  legs: ItineraryLegSnapshot[]
  outbound?: FlightOffer | null
  inbound?: FlightOffer | null
}

function legFromOffer(offer: FlightOffer, direction: ItineraryLegSnapshot['direction']): ItineraryLegSnapshot {
  const first = offer.segments[0]
  const last = offer.segments[offer.segments.length - 1]
  return {
    direction,
    from: first?.from.code || '',
    to: last?.to.code || '',
    fromCity: first?.from.city,
    toCity: last?.to.city,
    departAt: first?.departAt || '',
    arriveAt: last?.arriveAt || '',
    flightNumber: offer.flightNumber || first?.flightNumber || '',
    airlineCode: offer.airline.code,
    airlineName: offer.airline.name,
    cabin: offer.cabin,
    baggage: offer.fareRules?.baggage?.checkedBaggage || '',
  }
}

export function legsFromOffers(outbound?: FlightOffer | null, inbound?: FlightOffer | null): ItineraryLegSnapshot[] {
  const legs: ItineraryLegSnapshot[] = []
  if (outbound) legs.push(legFromOffer(outbound, 'outbound'))
  if (inbound) legs.push(legFromOffer(inbound, 'return'))
  return legs
}

function resolveCabin(cabin?: string) {
  const key = (cabin || '').toLowerCase() as CabinClass
  if (key === 'economy' || key === 'premium' || key === 'business' || key === 'first') return cabinLabel(key)
  return cabin || 'Economy'
}

function LegCard({ leg, reference, index }: { leg: ItineraryLegSnapshot; reference: string; index: number }) {
  const label = leg.direction === 'return' ? 'Return' : index === 0 ? 'Outbound' : `Leg ${index + 1}`
  const depTime = leg.departAt && leg.departAt.length > 10 ? formatTime(leg.departAt) : '—'
  const arrTime = leg.arriveAt && leg.arriveAt.length > 10 ? formatTime(leg.arriveAt) : '—'
  const depDate = formatDate(leg.departAt?.slice(0, 10) || '')

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <p className="text-sm font-bold text-red-600">
          {label} {leg.from} → {leg.to} | {depDate}
        </p>
        <p className="text-xs text-slate-600">
          Airline Reference: <span className="font-semibold text-slate-800">{reference}</span>
        </p>
      </div>
      <div className="grid gap-4 px-4 py-4 sm:grid-cols-[140px_1fr_auto_1fr]">
        <div>
          <p className="text-xl font-extrabold text-naall-navy">{leg.airlineCode || '—'}</p>
          <p className="mt-0.5 text-xs text-slate-700">
            {leg.airlineCode} {leg.flightNumber || 'TBA'}
          </p>
          <p className="text-xs capitalize text-slate-500">{resolveCabin(leg.cabin)}</p>
        </div>
        <div>
          <p className="text-2xl font-extrabold tracking-tight text-slate-900">
            {leg.from} {depTime}
          </p>
          <p className="mt-1 text-xs text-slate-500">{depDate}</p>
          <p className="text-xs text-slate-500">{leg.fromCity || leg.from}</p>
        </div>
        <div className="flex items-center justify-center text-naall-navy">
          <Plane className="size-5" style={{ transform: 'rotate(90deg)' }} />
        </div>
        <div className="text-right sm:text-left">
          <p className="text-2xl font-extrabold tracking-tight text-slate-900">
            {arrTime} {leg.to}
          </p>
          <p className="mt-1 text-xs text-slate-500">{formatDate(leg.arriveAt?.slice(0, 10) || leg.departAt?.slice(0, 10) || '')}</p>
          <p className="text-xs text-slate-500">{leg.toCity || leg.to}</p>
        </div>
      </div>
    </div>
  )
}

export function BookingItineraryView({
  reference,
  customerName,
  email,
  emailSent,
  holdAndFly,
  fareTotal,
  amountPaid,
  balanceDue = 0,
  currency,
  paymentRef,
  passengers,
  legs,
}: BookingItineraryViewProps) {
  const today = formatDate(new Date().toISOString().slice(0, 10))
  const adultCount = passengers.filter((p) => (p.type || 'adult') === 'adult').length || Math.max(1, passengers.length)

  return (
    <div className="mx-auto max-w-3xl overflow-hidden rounded-sm bg-white shadow-[0_18px_50px_-28px_rgba(0,26,71,0.35)] ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <img src="/brand/logo.png" alt={brand.shortName} className="size-12 rounded-full object-contain ring-1 ring-slate-200" />
          <div>
            <p className="text-lg font-extrabold text-naall-navy">{brand.shortName}</p>
            <p className="text-xs text-slate-500">{brand.tagline}</p>
          </div>
        </div>
        <div className="text-right">
          <a href={`mailto:${brand.privacyEmail}`} className="text-sm font-semibold text-red-600">
            {brand.privacyEmail}
          </a>
        </div>
      </div>

      <div className="bg-naall-navy px-5 py-8 text-center text-white sm:px-7">
        <h1 className="font-display text-3xl tracking-tight sm:text-4xl">It&apos;s Time To Travel!</h1>
        <p className="mt-3 text-sm text-white/90">
          Thank you for choosing{' '}
          <span className="rounded bg-naall-gold px-1.5 py-0.5 font-bold text-naall-deep">{brand.shortName}</span>.
        </p>
      </div>

      <div className="space-y-6 px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm">
              Dear : <strong>{customerName}</strong>
            </p>
            <p className="mt-2 text-sm font-bold">
              {brand.shortName} Ref : {reference}
            </p>
          </div>
          <p className="text-sm text-slate-500">{today}</p>
        </div>

        <p className="text-sm leading-relaxed text-slate-700">
          Congratulations! Your booking with <strong>{brand.name}</strong> is confirmed.
          {emailSent ? ' Your itinerary PDF was sent by email.' : email ? ` Check ${email} for your itinerary PDF.` : ''}{' '}
          <strong>This is a desk booking confirmation — not an airline e-ticket or PNR.</strong>{' '}
          {holdAndFly
            ? 'Hold & Fly deposit received; clear the balance with the desk before departure.'
            : 'The desk issues airline tickets after ticketing is completed.'}
        </p>

        <p className="flex items-center gap-2 text-sm font-semibold text-naall-navy">
          <Paperclip className="size-4" />
          {emailSent ? 'Itinerary PDF attached to your confirmation email.' : 'Itinerary PDF is included with the confirmation email.'}
        </p>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-900">Travel Itinerary</h2>
            <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold text-white">Booking Confirmed</span>
          </div>
          <div className="mb-4 space-y-1">
            {legs.map((leg) => (
              <p key={`${leg.direction}-${leg.from}-${leg.to}-${leg.departAt}`} className="text-lg font-bold tracking-wide text-slate-900">
                <span className="font-extrabold">{leg.from}</span>{' '}
                <span className="text-sm font-medium text-slate-400">{leg.fromCity || leg.from}</span>{' '}
                <span className="text-red-600">→</span>{' '}
                <span className="font-extrabold">{leg.to}</span>{' '}
                <span className="text-sm font-medium text-slate-400">{leg.toCity || leg.to}</span>
              </p>
            ))}
          </div>
          <div className="space-y-3">
            {legs.map((leg, index) => (
              <LegCard key={`${leg.direction}-${index}`} leg={leg} reference={reference} index={index} />
            ))}
          </div>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200">
          <div className="bg-slate-700 px-4 py-3 text-xs font-bold tracking-wide text-white uppercase">Passengers Details</div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Flight number</th>
                  <th className="px-3 py-2">Sector</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Baggage</th>
                  <th className="px-3 py-2">Reference</th>
                </tr>
              </thead>
              <tbody>
                {(passengers.length ? passengers : [{ firstName: customerName, lastName: '', type: 'adult' }]).map((person, pi) => {
                  const name = `${person.firstName || ''} ${person.lastName || ''}`.trim() || customerName
                  return (
                    <Fragment key={`${name}-${pi}`}>
                      <tr>
                        <td colSpan={5} className="px-3 pt-3 pb-1 text-sm font-bold text-slate-900">
                          {name} — <span className="font-medium capitalize text-slate-600">{person.type || 'adult'}</span>
                        </td>
                      </tr>
                      {legs.map((leg, li) => (
                        <tr key={`${pi}-${li}`} className="border-t border-slate-100 text-slate-700">
                          <td className="px-3 py-2">{leg.flightNumber || 'TBA'}</td>
                          <td className="px-3 py-2">
                            {leg.from} → {leg.to}
                            <span className="mt-0.5 block text-xs text-slate-400">
                              {leg.direction === 'return' ? 'Return' : 'Outbound'}
                            </span>
                          </td>
                          <td className="px-3 py-2">{formatDate(leg.departAt?.slice(0, 10) || '')}</td>
                          <td className="px-3 py-2">{leg.baggage || 'As per airline'}</td>
                          <td className="px-3 py-2">{reference}</td>
                        </tr>
                      ))}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200">
          <div className="bg-slate-700 px-4 py-3 text-xs font-bold tracking-wide text-white uppercase">Fare Details</div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2 text-left" />
                  <th className="px-3 py-2 text-right">Fare</th>
                  <th className="px-3 py-2 text-right">Paid</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-3 py-3">Adult x {adultCount}</td>
                  <td className="px-3 py-3 text-right">{formatMoney(fareTotal, currency)}</td>
                  <td className="px-3 py-3 text-right">{formatMoney(amountPaid, currency)}</td>
                  <td className="px-3 py-3 text-right font-bold">{formatMoney(fareTotal, currency)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="bg-red-50 px-4 py-4 text-right">
            <p className="text-lg font-extrabold text-red-700">
              Grand Total&nbsp;&nbsp;{formatMoney(fareTotal, currency)}
            </p>
          </div>
          <p className="px-4 py-2 text-xs text-slate-500">
            Payment: Paystack Ref {paymentRef || '—'}
            {balanceDue > 0 ? ` · Balance due ${formatMoney(balanceDue, currency)}` : ''}
          </p>
        </section>

        <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-600">
          <li>Use your {brand.shortName} reference when contacting support about this booking.</li>
          <li>Check-in usually opens 3 hours before departure and closes 1 hour before.</li>
          <li>Verify passenger names against ID / passport before travel.</li>
          <li>{brand.shortName} is not responsible for airline schedule changes after tickets are issued.</li>
        </ul>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            to="/bookings"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-naall-navy px-5 text-sm font-bold text-white"
          >
            See my bookings
          </Link>
          <Link
            to="/contact"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-5 text-sm font-bold text-naall-navy"
          >
            Write the desk
          </Link>
        </div>
      </div>

      <div className="bg-red-700 px-5 py-3 text-center text-[11px] text-white sm:px-7">
        Copyright © {new Date().getFullYear()} {brand.name} · RC {brand.rc}
      </div>
    </div>
  )
}
