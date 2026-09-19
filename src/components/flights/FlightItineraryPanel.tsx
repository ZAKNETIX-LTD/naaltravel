import { cabinLabel, formatDuration, formatTime } from '../../lib/format'
import type { FlightOffer, FlightSegment } from '../../types/flight'

function SegmentTimeline({ segments }: { segments: FlightSegment[] }) {
  return (
    <ol className="space-y-0">
      {segments.map((segment, index) => {
        const layover = segments[index + 1]
        return (
          <li key={`${segment.flightNumber}-${index}`}>
            <div className="flex gap-3">
              <div className="flex w-4 flex-col items-center">
                <span className="mt-1 size-2.5 rounded-full bg-naall-navy" />
                <span className="w-px flex-1 bg-slate-200" />
              </div>
              <div className="min-w-0 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-naall-ink">
                      {formatTime(segment.departAt)} {segment.from.code}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {segment.from.city} · {segment.departAt.slice(0, 10)}
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <p className="font-semibold text-naall-navy">{segment.flightNumber}</p>
                    <p>{formatDuration(segment.durationMinutes)}</p>
                    {segment.aircraft ? <p>{segment.aircraft}</p> : null}
                  </div>
                </div>
              </div>
            </div>
            {layover ? (
              <div className="mb-3 ml-7 rounded-lg bg-naall-mist px-3 py-2 text-[11px] text-slate-600">
                Connection in {segment.to.city} ({segment.to.code})
              </div>
            ) : (
              <div className="flex gap-3">
                <div className="flex w-4 flex-col items-center">
                  <span className="size-2.5 rounded-full bg-naall-gold" />
                </div>
                <div>
                  <p className="text-sm font-bold text-naall-ink">
                    {formatTime(segment.arriveAt)} {segment.to.code}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {segment.to.city} · {segment.arriveAt.slice(0, 10)}
                  </p>
                </div>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function LegPanel({ title, offer }: { title: string; offer: FlightOffer }) {
  const last = offer.segments[offer.segments.length - 1]
  const dest = last ? `${last.to.code} to ${last.to.city}` : ''
  return (
    <div className="rounded-2xl bg-naall-mist/80 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold tracking-[0.16em] text-naall-navy">
          {title} · {offer.segments[0]?.from.code} → {last?.to.code}
        </p>
        <p className="text-[11px] text-slate-500">
          {formatDuration(offer.durationMinutes)} · {offer.stops === 0 ? 'Non-stop' : `${offer.stops} stop${offer.stops > 1 ? 's' : ''}`}
        </p>
      </div>
      <SegmentTimeline segments={offer.segments} />
      <p className="mt-3 text-[11px] text-slate-500">
        {offer.fareRules?.baggage?.checkedBaggage ? `${offer.fareRules.baggage.checkedBaggage}` : 'Bags per airline rules'}
        {' · '}
        {cabinLabel(offer.cabin)}
        {offer.classOfService ? ` · ${offer.classOfService}` : ''}
        {dest ? ` · ${dest}` : ''}
      </p>
    </div>
  )
}

export function FlightItineraryPanel({
  outbound,
  inbound,
  extraLegs,
}: {
  outbound: FlightOffer
  inbound?: FlightOffer | null
  extraLegs?: FlightOffer[]
}) {
  const extras = extraLegs?.filter((leg) => leg.id !== outbound.id) ?? []
  return (
    <div className="grid gap-3 border-t border-dashed border-slate-200 pt-4 lg:grid-cols-2">
      <LegPanel title="Outbound" offer={outbound} />
      {inbound ? <LegPanel title="Return" offer={inbound} /> : null}
      {extras.map((leg, index) => (
        <LegPanel key={leg.id} title={`Leg ${index + 2}`} offer={leg} />
      ))}
    </div>
  )
}
