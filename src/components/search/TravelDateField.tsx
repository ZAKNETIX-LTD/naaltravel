import { useEffect, useRef, useState } from 'react'
import { format, parseISO, startOfDay } from 'date-fns'
import { DayPicker } from 'react-day-picker'
import { cn } from '../../lib/cn'
import { FieldSheet } from './FieldSheet'

type TravelDateFieldProps = {
  label: string
  value: string
  min?: Date
  onChange: (iso: string) => void
  className?: string
}

export function TravelDateField({ label, value, min, onChange, className }: TravelDateFieldProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = value ? parseISO(value) : undefined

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
        onClick={() => setOpen((current) => !current)}
        className="flex h-full w-full flex-col items-start justify-start px-0 py-1 text-left sm:py-2"
      >
        <span className="mb-1 text-xs font-light text-slate-500">{label}</span>
        <span className="space-y-0.5 sm:space-y-1">
          <span className="block truncate text-base font-bold text-naall-ink sm:text-xl">
            {selected ? format(selected, 'd MMM, yyyy') : 'Select date'}
          </span>
          <span className="block text-xs font-light text-slate-500 sm:text-sm">
            {selected ? format(selected, 'EEEE') : 'Choose a day'}
          </span>
        </span>
      </button>
      {open ? (
        <FieldSheet
          open={open}
          title={label}
          onClose={() => setOpen(false)}
          className="sm:w-max sm:max-w-[calc(100vw-1.5rem)] sm:p-3"
        >
          <DayPicker
            mode="single"
            selected={selected}
            onSelect={(next) => {
              if (!next) return
              onChange(format(next, 'yyyy-MM-dd'))
              setOpen(false)
            }}
            disabled={{ before: min ?? startOfDay(new Date()) }}
          />
        </FieldSheet>
      ) : null}
    </div>
  )
}
