import { useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cabinLabel, passengerTotal } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { CabinClass, PassengerCount } from '../../types/flight'
import { FieldSheet } from './FieldSheet'

type PassengerFieldProps = {
  passengers: PassengerCount
  onPassengersChange: (passengers: PassengerCount) => void
  className?: string
  compact?: boolean
  variant?: 'default' | 'compact' | 'strip'
  cabin?: CabinClass
  onCabinChange?: (cabin: CabinClass) => void
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  hint: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-x-4 p-3 hover:bg-slate-50 sm:gap-x-11">
      <div>
        <p className="text-lg font-semibold text-naall-ink">{label}</p>
        <p className="text-sm font-light text-slate-500">{hint}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-full bg-naall-navy text-white disabled:opacity-40 sm:size-8"
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="size-4" />
        </button>
        <span className="w-6 text-center text-sm font-semibold">{value}</span>
        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-full bg-naall-navy text-white disabled:opacity-40 sm:size-8"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label}`}
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}

function passengerHint(passengers: PassengerCount) {
  const parts: string[] = []
  if (passengers.adults) parts.push(passengers.adults === 1 ? 'Adult' : 'Adults')
  if (passengers.children) parts.push(passengers.children === 1 ? 'Child' : 'Children')
  if (passengers.infants) parts.push(passengers.infants === 1 ? 'Infant' : 'Infants')
  return parts.join(', ') || 'Adult'
}

export function PassengerCabinField({
  passengers,
  onPassengersChange,
  className,
  compact = false,
  variant,
  cabin,
  onCabinChange,
}: PassengerFieldProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const total = passengerTotal(passengers)
  const tone = variant ?? (compact ? 'compact' : 'default')

  return (
    <div ref={rootRef} className={cn('relative flex min-h-0 min-w-0 cursor-pointer items-center lg:h-full', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex h-auto w-full min-w-0 text-left',
          tone === 'strip' ? 'items-center gap-2 py-1' : 'flex-col items-start justify-start',
          tone === 'compact' ? 'px-0 py-0.5' : tone === 'default' ? 'px-0 py-1 sm:py-2' : '',
        )}
      >
        {tone === 'strip' ? (
          <>
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold tracking-[0.16em] text-slate-400">Travellers</span>
              <span className="block truncate text-sm font-bold text-naall-ink">{total}</span>
              <span className="block truncate text-xs text-slate-500">{cabin ? cabinLabel(cabin) : passengerHint(passengers)}</span>
            </span>
          </>
        ) : (
          <>
            <span className={cn('text-xs font-light text-slate-500', compact ? 'mb-0.5' : 'mb-1')}>{compact ? 'Passengers' : 'Passenger ?'}</span>
            <span className={cn(compact ? '' : 'space-y-0.5 sm:space-y-1')}>
              <span className={cn('block truncate font-bold text-naall-ink', compact ? 'text-sm' : 'text-base sm:text-xl')}>
                {total} {total === 1 ? 'Passenger' : 'Passengers'}
              </span>
              {compact ? null : <span className="block text-xs font-light text-slate-500 sm:text-sm">{passengerHint(passengers)}</span>}
            </span>
          </>
        )}
      </button>
      {open ? (
        <FieldSheet
          open={open}
          title="Passengers"
          onClose={() => setOpen(false)}
          anchorRef={rootRef}
          align="end"
          className="w-72"
        >
          {onCabinChange && cabin ? (
            <label className="block px-3 pt-3 text-xs font-medium text-slate-500">
              Cabin
              <select
                value={cabin}
                onChange={(event) => onCabinChange(event.target.value as CabinClass)}
                className="mt-1 h-10 w-full rounded-md border border-slate-200 px-2 text-sm text-naall-ink"
              >
                <option value="economy">Economy</option>
                <option value="business">Business</option>
                <option value="first">First</option>
              </select>
            </label>
          ) : null}
          <Stepper
            label="Adults"
            hint="12+ years"
            value={passengers.adults}
            min={1}
            max={9}
            onChange={(adults) =>
              onPassengersChange({
                ...passengers,
                adults,
                infants: Math.min(passengers.infants, adults),
              })
            }
          />
          <Stepper
            label="Children"
            hint="2-11 years"
            value={passengers.children}
            min={0}
            max={8}
            onChange={(children) => onPassengersChange({ ...passengers, children })}
          />
          <Stepper
            label="Infants"
            hint="Under 2 years"
            value={passengers.infants}
            min={0}
            max={passengers.adults}
            onChange={(infants) => onPassengersChange({ ...passengers, infants })}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-3 w-full rounded-xl bg-naall-navy py-3 text-sm font-semibold text-white sm:hidden"
          >
            Done
          </button>
        </FieldSheet>
      ) : null}
    </div>
  )
}
