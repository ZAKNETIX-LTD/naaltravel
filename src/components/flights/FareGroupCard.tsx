import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { FlightCard } from './FlightCard'
import { formatDuration, formatTime } from '../../lib/format'
import { pairKey, type FareGroup, type FarePair } from '../../lib/groupFares'
import { cn } from '../../lib/cn'

function clock(iso?: string) {
  if (!iso) return '—'
  try {
    return formatTime(iso)
  } catch {
    return '—'
  }
}

function flightLabel(flight?: FlightOffer) {
  if (!flight) return ''
  if (flight.flightNumber) return flight.flightNumber
  return flight.segments.map((segment) => segment.flightNumber).filter(Boolean).join(' · ')
}

function stopLabel(stops: number) {
  if (stops === 0) return 'Non-stop'
  return `${stops} stop${stops > 1 ? 's' : ''}`
}

export function FareGroupCard({
  group,
  selectedId,
  onSelect,
  onContinue,
}: {
  group: FareGroup
  selectedId?: string
  onSelect: (pair: FarePair) => void
  onContinue: () => void
}) {
  const [open, setOpen] = useState(false)
  const selected = group.options.find((pair) => pairKey(pair) === selectedId)
  const shown = selected || group.lead
  const extra = group.options.length > 1
  const leadId = useMemo(() => pairKey(group.lead), [group.lead])

  return (
    <div className="overflow-hidden rounded-3xl">
      <FlightCard
        offer={shown.outbound}
        returnOffer={shown.returnFlight}
        extraLegs={shown.legs}
        selected={Boolean(selected)}
        onSelect={() => onSelect(shown)}
        onContinue={onContinue}
      />
      {extra ? (
        <div className="-mt-3 rounded-b-3xl border border-t-0 border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-naall-navy sm:px-5"
          >
            <span>
              {open ? 'Hide other times' : `${group.options.length} times at this fare`}
            </span>
            <ChevronDown className={cn('size-4 transition', open ? 'rotate-180' : '')} />
          </button>
          {open
            ? group.options.map((pair) => {
                const first = pair.outbound.segments[0]
                const last = pair.outbound.segments[pair.outbound.segments.length - 1]
                const inboundFirst = pair.returnFlight?.segments[0]
                const inboundLast = pair.returnFlight?.segments[pair.returnFlight.segments.length - 1]
                const id = pairKey(pair)
                const active = id === (selectedId || leadId)
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelect(pair)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-left sm:px-5',
                      active ? 'bg-[#eef3fb]' : 'bg-white hover:bg-slate-50',
                    )}
                  >
                    <span>
                      <span className="block text-sm font-semibold text-naall-ink">
                        {clock(first?.departAt)} – {clock(last?.arriveAt)}
                        {inboundFirst && inboundLast
                          ? ` · return ${clock(inboundFirst.departAt)} – ${clock(inboundLast.arriveAt)}`
                          : ''}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {[flightLabel(pair.outbound), flightLabel(pair.returnFlight)].filter(Boolean).join(' · ')}
                        {' · '}
                        {stopLabel(pair.outbound.stops)}
                        {' · '}
                        {formatDuration(pair.outbound.durationMinutes)}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-naall-navy">{active ? 'Selected' : 'Choose'}</span>
                  </button>
                )
              })
            : null}
        </div>
      ) : null}
    </div>
  )
}
