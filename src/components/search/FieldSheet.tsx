import { useEffect, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

export function useLockBody(lock: boolean) {
  useEffect(() => {
    if (!lock) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [lock])
}

type FieldSheetProps = {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  className?: string
}

export function FieldSheet({ open, onClose, title, children, className }: FieldSheetProps) {
  useLockBody(open)
  if (!open) return null

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[65] bg-black/40 sm:hidden"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-[70] max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl',
          'sm:absolute sm:inset-x-auto sm:top-full sm:bottom-auto sm:z-40 sm:mt-1 sm:max-h-[min(24rem,70vh)] sm:w-[min(20rem,calc(100vw-1.5rem))] sm:rounded-md sm:border sm:border-slate-200 sm:p-0 sm:pb-0 sm:shadow-xl',
          className,
        )}
      >
        {title ? <p className="mb-3 text-sm font-semibold text-naall-navy sm:hidden">{title}</p> : null}
        {children}
      </div>
    </>
  )
}
