import { Plane } from 'lucide-react'
import { cabinLabel, formatDuration, formatMoney, formatTime } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { FlightOffer, FlightSegment } from '../../types/flight'

type FlightCardProps = {
  offer: FlightOffer
  selected?: boolean
  onSelect: () => void
}

function Itinerary({
  label,
  segments,
  durationMinutes,
  stops,
}: {
  label?: string
  segments: FlightSegment[]
  durationMinutes: number
  stops: number
}) {
  const first = segments[0]
  const last = segments[segments.length - 1]
  if (!first || !last) return null
  const stopsLabel = stops === 0 ? 'Non-stop' : `${stops} stop${stops > 1 ? 's' : ''}`
  return (
    <div>
      {label ? <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p> : null}
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xl font-bold text-naall-ink sm:text-2xl">{formatTime(first.departAt)}</p>
          <p className="text-sm font-semibold text-naall-navy">{first.from.code}</p>
        </div>
        <div className="min-w-0 flex-1 px-2">
          <p className="text-center text-xs text-slate-500">{formatDuration(durationMinutes)}</p>
          <div className="my-1 flex items-center gap-2">
            <span className="h-px flex-1 bg-slate-200" />
            <Plane className="size-4 text-naall-blue" />
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          <p className="text-center text-[11px] font-medium leading-4 text-slate-600 sm:text-xs">
            {stopsLabel}
            {stops ? ` · via ${segments.slice(0, -1).map((segment) => segment.to.code).join(', ')}` : ''}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold text-naall-ink sm:text-2xl">{formatTime(last.arriveAt)}</p>
          <p className="text-sm font-semibold text-naall-navy">{last.to.code}</p>
        </div>
      </div>
    </div>
  )
}

export function FlightCard({ offer, selected, onSelect }: FlightCardProps) {
  const returnStops = offer.returnSegments ? Math.max(0, offer.returnSegments.length - 1) : 0
  const returnDuration =
    offer.returnSegments && offer.returnSegments.length > 0
      ? Math.max(
          0,
          Math.round(
            (Date.parse(offer.returnSegments[offer.returnSegments.length - 1].arriveAt) -
              Date.parse(offer.returnSegments[0].departAt)) /
              60000,
          ),
        )
      : 0

  return (
    <article
      className={cn(
        'grid gap-4 rounded-2xl border bg-white p-4 shadow-sm sm:grid-cols-[1fr_auto] sm:items-center sm:p-5',
        selected ? 'border-naall-blue ring-2 ring-naall-blue/20' : 'border-slate-200',
      )}
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-naall-navy text-xs font-bold text-white">
            {offer.airline.code}
          </span>
          <div>
            <p className="font-semibold text-naall-ink">{offer.airline.name}</p>
            <p className="text-xs text-slate-500">
              {offer.segments.map((segment) => segment.flightNumber).join(' · ')}
              {offer.returnSegments?.length
                ? ` · ${offer.returnSegments.map((segment) => segment.flightNumber).join(' · ')}`
                : ''}{' '}
              · {cabinLabel(offer.cabin)}
              {offer.refundable ? ' · Hold & Fly eligible' : ''}
              {offer.source === 'amadeus' ? ' · Live fare' : ''}
            </p>
          </div>
        </div>
        <Itinerary
          label={offer.returnSegments?.length ? 'Outbound' : undefined}
          segments={offer.segments}
          durationMinutes={offer.durationMinutes}
          stops={offer.stops}
        />
        {offer.returnSegments?.length ? (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <Itinerary
              label="Return"
              segments={offer.returnSegments}
              durationMinutes={returnDuration}
              stops={returnStops}
            />
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="text-right">
          <p className="text-xl font-bold text-naall-navy">{formatMoney(offer.price, offer.currency)}</p>
          <p className="text-xs text-slate-500">{offer.seatsLeft} seats left</p>
          {offer.refundable ? (
            <p className="mt-1 text-[11px] font-semibold text-emerald-700">Refundable fare</p>
          ) : (
            <p className="mt-1 text-[11px] font-medium text-slate-400">Pay in full</p>
          )}
        </div>
        <button
          type="button"
          onClick={onSelect}
          className={
            selected
              ? 'w-full rounded-xl bg-naall-navy px-4 py-3 text-sm font-semibold text-white sm:w-auto sm:py-2'
              : 'w-full rounded-xl bg-naall-gold px-4 py-3 text-sm font-semibold text-naall-deep hover:bg-naall-gold-light sm:w-auto sm:py-2'
          }
        >
          {selected ? 'Selected' : 'Select'}
        </button>
      </div>
    </article>
  )
}
