import { Plane } from 'lucide-react'
import { brand } from '../../lib/brand'
import { cabinLabel, formatDate, formatMoney, formatTime } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { CabinClass, FlightOffer, PassengerDetails } from '../../types/flight'

function resolveCabin(cabin?: string) {
  const key = (cabin || '').toLowerCase() as CabinClass
  if (key === 'economy' || key === 'premium' || key === 'business' || key === 'first') {
    return cabinLabel(key)
  }
  return cabin || 'Economy'
}

export type ReservationTicketProps = {
  reference: string
  originCode: string
  destinationCode: string
  originCity?: string
  destinationCity?: string
  departDate?: string
  returnDate?: string
  airline?: string
  cabin?: string
  passengers?: Array<Pick<PassengerDetails, 'firstName' | 'lastName' | 'type'> | { firstName?: string; lastName?: string; type?: string }>
  fareTotal: number
  amountPaid?: number
  balanceDue?: number
  currency?: string
  holdAndFly?: boolean
  email?: string
  outbound?: FlightOffer | null
  inbound?: FlightOffer | null
  className?: string
}

function Notch() {
  return (
    <div className="relative flex items-center">
      <span className="absolute -left-3 size-6 rounded-full bg-naall-mist" />
      <span className="absolute -right-3 size-6 rounded-full bg-naall-mist" />
      <div className="mx-3 h-px w-full border-t border-dashed border-naall-gold/50" />
    </div>
  )
}

function LegStrip({
  label,
  offer,
  fallbackFrom,
  fallbackTo,
  fallbackDate,
}: {
  label: string
  offer?: FlightOffer | null
  fallbackFrom: string
  fallbackTo: string
  fallbackDate?: string
}) {
  const first = offer?.segments?.[0]
  const last = offer?.segments?.[offer.segments.length - 1]
  const from = first?.from.code || fallbackFrom
  const to = last?.to.code || fallbackTo
  const depTime = first?.departAt ? formatTime(first.departAt) : '—'
  const arrTime = last?.arriveAt ? formatTime(last.arriveAt) : '—'
  const date = first?.departAt?.slice(0, 10) || fallbackDate

  return (
    <div className="px-5 py-4 sm:px-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[10px] font-bold tracking-[0.22em] text-naall-gold uppercase">{label}</p>
        {date ? <p className="text-xs text-slate-500">{formatDate(date)}</p> : null}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <div>
          <p className="font-display text-3xl font-semibold tracking-tight text-naall-navy sm:text-4xl">{from}</p>
          <p className="mt-1 text-xs text-slate-500">{first?.from.city || 'Depart'}</p>
          <p className="mt-2 font-mono text-sm font-semibold text-naall-ink">{depTime}</p>
        </div>
        <div className="flex flex-col items-center gap-1 pb-1">
          <div className="flex items-center gap-2 text-naall-navy/40">
            <span className="h-px w-6 bg-current sm:w-10" />
            <Plane className="size-4 text-naall-gold" style={{ transform: 'rotate(90deg)' }} />
            <span className="h-px w-6 bg-current sm:w-10" />
          </div>
          <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
            {offer?.stops === 0 ? 'Non-stop' : offer ? `${offer.stops} stop${offer.stops > 1 ? 's' : ''}` : 'Flight'}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-semibold tracking-tight text-naall-navy sm:text-4xl">{to}</p>
          <p className="mt-1 text-xs text-slate-500">{last?.to.city || 'Arrive'}</p>
          <p className="mt-2 font-mono text-sm font-semibold text-naall-ink">{arrTime}</p>
        </div>
      </div>
    </div>
  )
}

export function ReservationTicket({
  reference,
  originCode,
  destinationCode,
  originCity,
  destinationCity,
  departDate,
  returnDate,
  airline,
  cabin,
  passengers = [],
  fareTotal,
  amountPaid,
  balanceDue,
  currency = brand.currency,
  holdAndFly,
  email,
  outbound,
  inbound,
  className,
}: ReservationTicketProps) {
  const paid = amountPaid ?? fareTotal
  const due = balanceDue ?? Math.max(0, fareTotal - paid)
  const lead = passengers[0]
  const leadName = lead ? `${lead.firstName || ''} ${lead.lastName || ''}`.trim() : 'Guest'

  return (
    <article
      className={cn(
        'overflow-hidden rounded-[1.75rem] bg-[#fffcf6] shadow-[0_24px_60px_-28px_rgba(0,26,71,0.45)] ring-1 ring-naall-navy/10',
        className,
      )}
    >
      <div className="relative overflow-hidden bg-linear-to-br from-naall-deep via-naall-navy to-naall-blue px-5 py-5 text-white sm:px-7 sm:py-6">
        <div className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-naall-gold/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 size-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.28em] text-naall-gold-light uppercase">
              {brand.shortName} desk reservation
            </p>
            <p className="mt-2 font-mono text-2xl tracking-[0.12em] sm:text-3xl">{reference}</p>
            <p className="mt-2 text-sm text-white/75">
              {originCity || originCode} → {destinationCity || destinationCode}
            </p>
          </div>
          <div className="rounded-xl border-2 border-naall-gold-light/80 px-3 py-2 text-center shadow-[inset_0_0_0_1px_rgba(232,197,71,0.25)]">
            <p className="text-[10px] font-extrabold tracking-[0.2em] text-naall-gold-light uppercase">
              {holdAndFly ? 'Hold & Fly' : 'Booked'}
            </p>
            <p className="mt-0.5 text-[10px] text-white/70">Booking only · not issued</p>
          </div>
        </div>
      </div>

      <LegStrip
        label="Outbound"
        offer={outbound}
        fallbackFrom={originCode}
        fallbackTo={destinationCode}
        fallbackDate={departDate}
      />
      {inbound || returnDate ? (
        <>
          <Notch />
          <LegStrip
            label="Return"
            offer={inbound}
            fallbackFrom={destinationCode}
            fallbackTo={originCode}
            fallbackDate={returnDate}
          />
        </>
      ) : null}

      <Notch />

      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-7">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">Passenger</p>
          <p className="mt-1 text-base font-bold text-naall-ink">{leadName || 'Guest'}</p>
          <p className="mt-1 text-xs text-slate-500">
            {passengers.length || 1} traveller{(passengers.length || 1) > 1 ? 's' : ''}
            {email ? ` · ${email}` : ''}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-[10px] font-bold tracking-[0.18em] text-slate-400 uppercase">Carrier</p>
          <p className="mt-1 text-base font-bold text-naall-ink">{airline || outbound?.airline.name || 'Desk ticketing'}</p>
          <p className="mt-1 text-xs text-slate-500">{resolveCabin(cabin || outbound?.cabin)}</p>
        </div>
      </div>

      <div className="mx-5 mb-5 rounded-2xl bg-naall-deep px-4 py-4 text-white sm:mx-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] text-naall-gold-light uppercase">
              {holdAndFly ? 'Deposit paid' : 'Amount paid'}
            </p>
            <p className="mt-1 font-mono text-2xl tracking-wide">{formatMoney(paid, currency)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold tracking-[0.18em] text-white/50 uppercase">Fare total</p>
            <p className="mt-1 text-sm font-semibold text-white/90">{formatMoney(fareTotal, currency)}</p>
            {due > 0 ? (
              <p className="mt-1 text-xs text-naall-gold-light">Balance {formatMoney(due, currency)}</p>
            ) : (
              <p className="mt-1 text-xs text-emerald-300">Paid in full</p>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-dashed border-slate-200 bg-[#f8f4ea] px-5 py-3 text-center text-[11px] leading-relaxed text-slate-500 sm:px-7">
        Desk booking only · No airline ticket issued yet · Ticketing is done later by {brand.shortName} · RC{' '}
        {brand.rc}
      </div>
    </article>
  )
}
