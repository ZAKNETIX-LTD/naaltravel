import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cabinLabel, formatMoney } from '../../lib/format'
import { cn } from '../../lib/cn'
import { brand } from '../../lib/brand'
import type { FlightOffer } from '../../types/flight'
import { FlightPath } from './FlightPath'
import { FlightItineraryPanel } from './FlightItineraryPanel'

type FlightCardProps = {
  offer: FlightOffer
  returnOffer?: FlightOffer
  extraLegs?: FlightOffer[]
  selected?: boolean
  onSelect: () => void
  onContinue?: () => void
}

export function FlightCard({ offer, returnOffer, extraLegs, selected, onSelect, onContinue }: FlightCardProps) {
  const [open, setOpen] = useState(false)
  const inbound = returnOffer || (offer.returnSegments?.length
    ? { ...offer, segments: offer.returnSegments, durationMinutes: 0, stops: Math.max(0, offer.returnSegments.length - 1) }
    : null)
  const inboundDuration =
    inbound && inbound.segments.length > 0
      ? inbound.durationMinutes ||
        Math.max(
          0,
          Math.round(
            (Date.parse(inbound.segments[inbound.segments.length - 1].arriveAt) - Date.parse(inbound.segments[0].departAt)) / 60000,
          ),
        )
      : 0
  const legs = extraLegs?.filter((leg) => leg.id !== offer.id) ?? []
  const logo = offer.airlineLogo || `https://images.kiwi.com/airlines/64/${offer.airline.code}.png`
  const flightNos = [offer.flightNumber, inbound?.flightNumber].filter(Boolean).join(' · ')

  return (
    <article
      className={cn(
        'overflow-hidden rounded-3xl border bg-white shadow-[0_12px_40px_-32px_rgba(0,48,135,0.5)]',
        selected ? 'border-naall-gold ring-2 ring-naall-gold/25' : 'border-slate-200',
      )}
    >
      <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <img
              src={logo}
              alt=""
              className="size-9 object-contain"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
            <div className="min-w-0">
              <p className="truncate font-semibold text-naall-ink">{offer.airline.name}</p>
              <p className="text-xs text-slate-500">
                {flightNos || offer.segments.map((segment) => segment.flightNumber).join(' · ')}
                {' · '}
                {cabinLabel(offer.cabin)}
              </p>
            </div>
            {offer.sourceChannel === 'NDC' ? (
              <span className="rounded-full bg-naall-navy/10 px-2 py-0.5 text-[10px] font-bold tracking-wide text-naall-navy">
                NDC
              </span>
            ) : null}
          </div>
          <FlightPath
            label={inbound || legs.length ? 'Depart' : 'Flight'}
            segments={offer.segments}
            durationMinutes={offer.durationMinutes}
            stops={offer.stops}
          />
          {inbound ? (
            <div className="mt-4">
              <FlightPath
                label="Return"
                segments={inbound.segments}
                durationMinutes={inboundDuration}
                stops={inbound.stops}
              />
            </div>
          ) : null}
          {legs.map((leg, index) => (
            <div key={leg.id} className="mt-4">
              <FlightPath
                label={`Leg ${index + 2}`}
                segments={leg.segments}
                durationMinutes={leg.durationMinutes}
                stops={leg.stops}
              />
            </div>
          ))}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {offer.refundable ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                {brand.holdAndFly}
              </span>
            ) : (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">Ticket in full</span>
            )}
            {offer.fareRules?.baggage?.checkedBaggage ? (
              <span className="text-[11px] text-slate-500">{offer.fareRules.baggage.checkedBaggage}</span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-4 lg:border-t-0 lg:border-l lg:border-dashed lg:pl-5 lg:pt-0">
          <div className="text-right">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400">Offer total</p>
            <p className="text-2xl font-bold text-naall-navy">{formatMoney(offer.price, offer.currency)}</p>
            <p className="text-[11px] text-slate-400">{offer.seatsLeft} seats</p>
          </div>
          <button
            type="button"
            onClick={() => (selected && onContinue ? onContinue() : onSelect())}
            className={cn(
              'rounded-full px-4 py-2.5 text-sm font-bold',
              selected ? 'bg-naall-navy text-white' : 'bg-naall-gold text-naall-deep hover:bg-naall-gold-light',
            )}
          >
            {selected ? 'Continue' : 'Select fare'}
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-2 sm:px-5">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-naall-navy"
        >
          Itinerary
          <ChevronDown className={cn('size-4 transition', open ? 'rotate-180' : '')} />
        </button>
        {offer.fareRules?.changePolicy || offer.fareRules?.cancellationPolicy ? (
          <p className="truncate text-[11px] text-slate-400">
            {offer.fareRules.cancellationPolicy || offer.fareRules.changePolicy}
          </p>
        ) : null}
      </div>
      {open ? (
        <div className="px-4 pb-4 sm:px-5">
          <FlightItineraryPanel outbound={offer} inbound={inbound} extraLegs={legs} />
        </div>
      ) : null}
    </article>
  )
}
