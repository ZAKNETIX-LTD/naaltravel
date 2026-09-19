import { useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { FieldSheet } from './FieldSheet'

export type OptionItem<T extends string | number> = {
  id: T
  title: string
  hint?: string
}

type OptionFieldProps<T extends string | number> = {
  label: string
  value: T
  options: OptionItem<T>[]
  onChange: (value: T) => void
  className?: string
}

export function OptionField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  className,
}: OptionFieldProps<T>) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.id === value)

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
            {selected?.title ?? 'Select'}
          </span>
          <span className="block truncate text-xs font-light text-slate-500 sm:text-sm">
            {selected?.hint ?? 'Choose an option'}
          </span>
        </span>
      </button>
      {open ? (
        <FieldSheet open={open} title={label} onClose={() => setOpen(false)} anchorRef={rootRef} className="w-72">
          <ul>
            {options.map((option) => (
              <li key={String(option.id)}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.id)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex min-h-11 w-full flex-col items-start px-3 py-3 text-left hover:bg-slate-50',
                    option.id === value ? 'bg-slate-50' : '',
                  )}
                >
                  <span className="text-sm font-semibold text-naall-ink">{option.title}</span>
                  {option.hint ? <span className="text-xs text-slate-500">{option.hint}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </FieldSheet>
      ) : null}
    </div>
  )
}
