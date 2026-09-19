import { useRef, useState } from 'react'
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
  compact?: boolean
  variant?: 'default' | 'compact' | 'strip'
}

export function TravelDateField({ label, value, min, onChange, className, compact = false, variant }: TravelDateFieldProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = value ? parseISO(value) : undefined
  const tone = variant ?? (compact ? 'compact' : 'default')

  return (
    <div ref={rootRef} className={cn('relative flex min-h-0 min-w-0 cursor-pointer items-center lg:h-full', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'flex h-full w-full min-w-0 text-left',
          tone === 'strip' ? 'items-center gap-2 py-1' : 'flex-col items-start justify-start',
          tone === 'compact' ? 'px-0 py-0.5' : tone === 'default' ? 'px-0 py-1 sm:py-2' : '',
        )}
      >
        {tone === 'strip' ? (
          <>
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold tracking-[0.16em] text-slate-400">{label}</span>
              <span className="block truncate text-sm font-bold text-naall-ink">
                {selected ? format(selected, 'd MMM yyyy') : 'Pick a date'}
              </span>
            </span>
          </>
        ) : (
          <>
            <span className={cn('text-xs font-light text-slate-500', compact ? 'mb-0.5' : 'mb-1')}>{label}</span>
            <span className={cn(compact ? '' : 'space-y-0.5 sm:space-y-1')}>
              <span className={cn('block truncate font-bold text-naall-ink', compact ? 'text-sm' : 'text-base sm:text-xl')}>
                {selected ? format(selected, compact ? 'd MMM yyyy' : 'd MMM, yyyy') : 'Select date'}
              </span>
              {compact ? null : (
                <span className="block text-xs font-light text-slate-500 sm:text-sm">
                  {selected ? format(selected, 'EEEE') : 'Choose a day'}
                </span>
              )}
            </span>
          </>
        )}
      </button>
      {open ? (
        <FieldSheet
          open={open}
          title={label}
          onClose={() => setOpen(false)}
          anchorRef={rootRef}
          className="w-max max-w-[calc(100vw-1.5rem)] p-3"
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
