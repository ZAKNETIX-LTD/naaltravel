import { useEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { passengerTotal } from '../../lib/format'
import { cn } from '../../lib/cn'
import type { PassengerCount } from '../../types/flight'

type PassengerFieldProps = {
  passengers: PassengerCount
  onPassengersChange: (passengers: PassengerCount) => void
  className?: string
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
          className="flex size-5 items-center justify-center rounded-full bg-naall-navy text-white disabled:opacity-40"
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="size-3" />
        </button>
        <span className="w-4 text-center text-sm">{value}</span>
        <button
          type="button"
          className="flex size-5 items-center justify-center rounded-full bg-naall-navy text-white disabled:opacity-40"
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label}`}
        >
          <Plus className="size-3" />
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

export function PassengerCabinField({ passengers, onPassengersChange, className }: PassengerFieldProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const total = passengerTotal(passengers)

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  return (
    <div ref={rootRef} className={cn('relative flex min-h-0 min-w-0 cursor-pointer items-center lg:h-full', className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-auto w-full flex-col items-start justify-start px-0 py-1 text-left sm:py-2"
      >
        <span className="mb-1 text-xs font-light text-slate-500">Passenger ?</span>
        <span className="space-y-0.5 sm:space-y-1">
          <span className="block truncate text-base font-bold text-naall-ink sm:text-xl">
            {total} Passenger{total === 1 ? '' : 's'}
          </span>
          <span className="block text-xs font-light text-slate-500 sm:text-sm">{passengerHint(passengers)}</span>
        </span>
      </button>
      {open ? (
        <div className="absolute top-full left-0 z-40 mt-2 w-full max-w-[min(18rem,calc(100vw-1.5rem))] rounded-md border border-slate-200 bg-white shadow-xl sm:right-0 sm:left-auto sm:w-72">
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
        </div>
      ) : null}
    </div>
  )
}
