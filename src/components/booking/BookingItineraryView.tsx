import { Link } from 'react-router-dom'
import { Briefcase, CheckCircle2, Clock3, Mail, Plane, Ticket } from 'lucide-react'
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
  /** Airline PNR when Amadeus create-order succeeded */
  pnr?: string
  ticketNumbers?: string[]
  airline?: string
  cabin?: string
  fareTotal: number
  amountPaid: number
  balanceDue?: number
  currency: string
  paymentRef?: string
  passengers: Array<
    | Pick<PassengerDetails, 'firstName' | 'lastName' | 'type'>
    | { firstName?: string; lastName?: string; type?: string }
  >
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

function Perforation() {
  return (
    <div className="relative flex items-center bg-white" aria-hidden>
      <span className="absolute -left-3 size-6 rounded-full bg-[#e8edf5]" />
      <span className="absolute -right-3 size-6 rounded-full bg-[#e8edf5]" />
      <div className="mx-4 h-px w-full border-t border-dashed border-slate-300" />
    </div>
  )
}

function FlightTicket({
  leg,
  airlineRef,
  index,
}: {
  leg: ItineraryLegSnapshot
  airlineRef: string
  index: number
}) {
  const label = leg.direction === 'return' ? 'Return' : index === 0 ? 'Outbound' : `Leg ${index + 1}`
  const depTime = leg.departAt && leg.departAt.length > 10 ? formatTime(leg.departAt) : '—'
  const arrTime = leg.arriveAt && leg.arriveAt.length > 10 ? formatTime(leg.arriveAt) : '—'
  const depDate = formatDate(leg.departAt?.slice(0, 10) || '')
  const arrDate = formatDate(leg.arriveAt?.slice(0, 10) || leg.departAt?.slice(0, 10) || '')

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_40px_-28px_rgba(0,26,71,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 sm:px-5">
        <p className="text-[11px] font-bold tracking-[0.16em] text-naall-navy uppercase">
          {label} · {leg.from} → {leg.to}
        </p>
        <p className="font-mono text-[11px] font-semibold tracking-wide text-slate-600">
          {airlineRef}
        </p>
      </div>

      <div className="grid gap-5 px-4 py-5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end sm:gap-4 sm:px-5">
        <div>
          <p className="font-display text-4xl leading-none tracking-tight text-naall-navy sm:text-5xl">
            {leg.from}
          </p>
          <p className="mt-1.5 truncate text-xs text-slate-500">{leg.fromCity || 'Depart'}</p>
          <p className="mt-3 font-mono text-lg font-semibold text-naall-ink">{depTime}</p>
          <p className="mt-0.5 text-xs text-slate-500">{depDate}</p>
        </div>

        <div className="flex flex-row items-center justify-center gap-3 sm:flex-col sm:gap-1.5 sm:pb-2">
          <div className="flex items-center gap-2 text-naall-navy/35">
            <span className="hidden h-px w-8 bg-current sm:block sm:w-12" />
            <span className="flex size-9 items-center justify-center rounded-full bg-naall-navy/5 ring-1 ring-naall-navy/10">
              <Plane className="size-4 text-naall-gold" style={{ transform: 'rotate(90deg)' }} />
            </span>
            <span className="hidden h-px w-8 bg-current sm:block sm:w-12" />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-naall-navy">
              {leg.airlineCode} {leg.flightNumber || 'TBA'}
            </p>
            <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
              {resolveCabin(leg.cabin)}
            </p>
          </div>
        </div>

        <div className="sm:text-right">
          <p className="font-display text-4xl leading-none tracking-tight text-naall-navy sm:text-5xl">
            {leg.to}
          </p>
          <p className="mt-1.5 truncate text-xs text-slate-500 sm:ml-auto sm:max-w-[12rem]">
            {leg.toCity || 'Arrive'}
          </p>
          <p className="mt-3 font-mono text-lg font-semibold text-naall-ink">{arrTime}</p>
          <p className="mt-0.5 text-xs text-slate-500">{arrDate}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100 sm:grid-cols-4">
        <div className="bg-white px-4 py-3">
          <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            <Ticket className="size-3" /> Flight
          </p>
          <p className="mt-1 text-sm font-bold text-naall-ink">
            {leg.airlineCode} {leg.flightNumber || 'TBA'}
          </p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            <Briefcase className="size-3" /> Baggage
          </p>
          <p className="mt-1 text-sm font-semibold text-naall-ink">{leg.baggage || 'As per fare'}</p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            <Clock3 className="size-3" /> Cabin
          </p>
          <p className="mt-1 text-sm font-semibold text-naall-ink">{resolveCabin(leg.cabin)}</p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">Carrier</p>
          <p className="mt-1 truncate text-sm font-semibold text-naall-ink">
            {leg.airlineName || leg.airlineCode || '—'}
          </p>
        </div>
      </div>
    </article>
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
  pnr,
  ticketNumbers,
  passengers,
  legs,
  airline,
  cabin,
}: BookingItineraryViewProps) {
  const today = formatDate(new Date().toISOString().slice(0, 10))
  const airlinePnr = String(pnr || '').trim()
  const tickets = (ticketNumbers || []).map((t) => String(t).trim()).filter(Boolean)
  const airlineRef = airlinePnr || reference
  const paxList = passengers.length ? passengers : [{ firstName: customerName, lastName: '', type: 'adult' }]
  const primaryRoute = legs[0]
  const confirmed = Boolean(airlinePnr)

  return (
    <div className="mx-auto max-w-3xl">
      <article className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_24px_60px_-28px_rgba(0,26,71,0.4)] ring-1 ring-naall-navy/10">
        {/* Ticket header stub */}
        <div className="relative overflow-hidden bg-linear-to-br from-naall-deep via-naall-navy to-naall-blue px-5 py-6 text-white sm:px-7 sm:py-7">
          <div className="pointer-events-none absolute -top-20 -right-12 size-52 rounded-full bg-naall-gold/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 size-44 rounded-full bg-white/10 blur-2xl" />

          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/brand/logo.png"
                alt={brand.shortName}
                className="size-11 rounded-full bg-white object-contain ring-2 ring-white/20 sm:size-12"
              />
              <div>
                <p className="text-[10px] font-bold tracking-[0.24em] text-naall-gold-light uppercase">
                  {confirmed ? 'Airline e-ticket / PNR' : `${brand.shortName} reservation`}
                </p>
                <p className="mt-0.5 text-lg font-extrabold tracking-tight sm:text-xl">{brand.shortName}</p>
              </div>
            </div>
            <div
              className={`rounded-xl border px-3 py-2 text-center ${
                confirmed
                  ? 'border-emerald-300/50 bg-emerald-400/15'
                  : 'border-naall-gold-light/60 bg-naall-gold/10'
              }`}
            >
              <p className="flex items-center justify-center gap-1 text-[10px] font-extrabold tracking-[0.18em] uppercase">
                <CheckCircle2 className="size-3.5" />
                {confirmed ? 'Confirmed' : holdAndFly ? 'Hold & Fly' : 'On file'}
              </p>
              <p className="mt-0.5 text-[10px] text-white/70">{today}</p>
            </div>
          </div>

          <div className="relative mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-white/50 uppercase">
                {brand.shortName} reference
              </p>
              <p className="mt-1 font-mono text-xl tracking-[0.14em] sm:text-2xl">{reference}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-bold tracking-[0.18em] text-white/50 uppercase">Airline PNR</p>
              <p
                className={`mt-1 font-mono text-xl tracking-[0.14em] sm:text-2xl ${
                  airlinePnr ? 'text-naall-gold-light' : 'text-white/45'
                }`}
              >
                {airlinePnr || 'Pending'}
              </p>
            </div>
          </div>

          {primaryRoute ? (
            <p className="relative mt-4 text-sm text-white/80">
              {primaryRoute.fromCity || primaryRoute.from} → {legs[legs.length - 1]?.toCity || primaryRoute.to}
              {airline || primaryRoute.airlineName
                ? ` · ${airline || primaryRoute.airlineName}`
                : ''}
              {cabin || primaryRoute.cabin ? ` · ${resolveCabin(cabin || primaryRoute.cabin)}` : ''}
            </p>
          ) : null}
        </div>

        <Perforation />

        {/* Greeting + status */}
        <div className="space-y-3 px-5 py-5 sm:px-7">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">Passenger</p>
              <p className="mt-1 text-lg font-bold text-naall-ink">{customerName}</p>
              {email ? <p className="mt-0.5 text-xs text-slate-500">{email}</p> : null}
            </div>
            <p className="text-xs text-slate-400">{paxList.length} traveller{paxList.length > 1 ? 's' : ''}</p>
          </div>

          <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-600 ring-1 ring-slate-100">
            {confirmed ? (
              <>
                Your airline reservation is confirmed
                {tickets.length ? (
                  <>
                    {' '}
                    with e-ticket {tickets.join(', ')}.
                  </>
                ) : (
                  <>
                    {' '}
                    under PNR <strong className="text-naall-navy">{airlinePnr}</strong>. Tickets may still be
                    issued by the desk.
                  </>
                )}
                {holdAndFly ? ' Hold & Fly deposit received — clear the balance before departure.' : ''}
              </>
            ) : (
              <>
                Desk reservation on file — not an airline PNR yet.
                {holdAndFly
                  ? ' Hold & Fly deposit received; clear the balance with the desk before departure.'
                  : ' The desk will assist if seats still need confirming.'}
              </>
            )}
            {emailSent ? ' Itinerary PDF sent by email.' : email ? ` Check ${email} for your PDF.` : ''}
          </p>

          {(emailSent || email) && (
            <p className="flex items-center gap-2 text-xs font-semibold text-naall-navy">
              <Mail className="size-3.5 shrink-0" />
              {emailSent ? 'Itinerary PDF attached to your confirmation email.' : 'Itinerary PDF is included with the confirmation email.'}
            </p>
          )}

          {tickets.length ? (
            <p className="text-xs font-semibold text-slate-600">
              E-ticket number{tickets.length > 1 ? 's' : ''}:{' '}
              <span className="font-mono text-naall-navy">{tickets.join(', ')}</span>
            </p>
          ) : null}
        </div>

        <Perforation />

        {/* Flight coupons */}
        <div className="space-y-4 px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="text-sm font-extrabold tracking-tight text-naall-ink">Flight coupon</h2>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold tracking-wide text-emerald-800 uppercase">
              {confirmed ? 'Seats held' : 'On desk'}
            </span>
          </div>
          <div className="space-y-4">
            {legs.map((leg, index) => (
              <FlightTicket key={`${leg.direction}-${index}`} leg={leg} airlineRef={airlineRef} index={index} />
            ))}
          </div>
        </div>

        <Perforation />

        {/* Travellers — stacked on mobile, no wide table */}
        <div className="px-5 py-5 sm:px-7">
          <h2 className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">Travellers</h2>
          <ul className="mt-3 space-y-2">
            {paxList.map((person, pi) => {
              const name = `${person.firstName || ''} ${person.lastName || ''}`.trim() || customerName
              return (
                <li
                  key={`${name}-${pi}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-3 ring-1 ring-slate-100"
                >
                  <div>
                    <p className="text-sm font-bold text-naall-ink">{name}</p>
                    <p className="text-[11px] capitalize text-slate-500">{person.type || 'adult'}</p>
                  </div>
                  <p className="font-mono text-xs font-semibold tracking-wide text-naall-navy">{airlineRef}</p>
                </li>
              )
            })}
          </ul>
        </div>

        <Perforation />

        {/* Fare stub */}
        <div className="bg-naall-deep px-5 py-5 text-white sm:px-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-naall-gold-light uppercase">
                {holdAndFly ? 'Deposit paid' : 'Amount paid'}
              </p>
              <p className="mt-1 font-mono text-2xl tracking-wide sm:text-3xl">
                {formatMoney(amountPaid, currency)}
              </p>
              <p className="mt-2 text-[11px] text-white/55">
                Paystack {paymentRef || '—'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold tracking-[0.18em] text-white/45 uppercase">Fare total</p>
              <p className="mt-1 text-lg font-semibold">{formatMoney(fareTotal, currency)}</p>
              {balanceDue > 0 ? (
                <p className="mt-1 text-xs text-naall-gold-light">Balance due {formatMoney(balanceDue, currency)}</p>
              ) : (
                <p className="mt-1 text-xs text-emerald-300">Paid in full</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-7">
          <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-500">
            <li>Quote {airlinePnr ? 'airline PNR or ' : ''}
              {brand.shortName} reference when contacting support.</li>
            <li>Online check-in usually opens 24–48 hours before departure.</li>
            <li>Passenger names must match passport / ID exactly.</li>
          </ul>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Link
              to="/bookings"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-naall-navy px-5 text-sm font-bold text-white"
            >
              See my bookings
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-bold text-naall-navy"
            >
              Write the desk
            </Link>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-center text-[10px] text-slate-500 sm:px-7">
          © {new Date().getFullYear()} {brand.name} · RC {brand.rc}
        </div>
      </article>
    </div>
  )
}
