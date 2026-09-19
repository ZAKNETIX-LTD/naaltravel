import { formatDuration, formatTime } from '../../lib/format'
import type { FlightSegment } from '../../types/flight'

type FlightPathProps = {
  label: string
  segments: FlightSegment[]
  durationMinutes: number
  stops: number
}

export function FlightPath({ label, segments, durationMinutes, stops }: FlightPathProps) {
  const first = segments[0]
  const last = segments[segments.length - 1]
  if (!first || !last) return null
  const vias = segments.slice(0, -1).map((segment) => segment.to.code)
  const stopsLabel = stops === 0 ? 'Non-stop' : `${stops} stop${stops > 1 ? 's' : ''}`

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-[4.5rem]">
        <p className="text-[10px] font-bold tracking-[0.16em] text-naall-gold">{label}</p>
        <p className="text-xl font-bold tabular-nums text-naall-ink sm:text-2xl">{formatTime(first.departAt)}</p>
        <p className="text-xs font-semibold text-naall-navy">{first.from.code}</p>
        <p className="text-[11px] text-slate-400">{first.from.city}</p>
      </div>
      <div className="min-w-0 px-1">
        <p className="text-center text-[11px] text-slate-500">{formatDuration(durationMinutes)}</p>
        <div className="mt-1 flex items-center gap-1">
          <span className="size-2 shrink-0 rounded-full bg-naall-navy" />
          <span className="h-px min-w-3 flex-1 bg-linear-to-r from-naall-navy to-naall-gold/80" />
          {vias.map((code) => (
            <span
              key={`${code}-${label}`}
              className="rounded-md bg-[#f7f1dc] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-naall-navy"
            >
              {code}
            </span>
          ))}
          {vias.length ? <span className="h-px min-w-3 flex-1 bg-naall-gold" /> : null}
          <span className="size-2 shrink-0 rounded-full bg-naall-gold" />
        </div>
        <p className="mt-1 text-center text-[11px] font-medium text-slate-500">{stopsLabel}</p>
      </div>
      <div className="min-w-[4.5rem] text-right">
        <p className="text-xl font-bold tabular-nums text-naall-ink sm:text-2xl">{formatTime(last.arriveAt)}</p>
        <p className="text-xs font-semibold text-naall-navy">{last.to.code}</p>
        <p className="text-[11px] text-slate-400">{last.to.city}</p>
      </div>
    </div>
  )
}
