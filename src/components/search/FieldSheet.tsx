import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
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
  anchorRef: RefObject<HTMLElement | null>
  align?: 'start' | 'end'
}

const DESKTOP_MQ = '(min-width: 640px)'

function useDesktop() {
  const [desktop, setDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MQ).matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_MQ)
    const onChange = () => setDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return desktop
}

export function FieldSheet({
  open,
  onClose,
  title,
  children,
  className,
  anchorRef,
  align = 'start',
}: FieldSheetProps) {
  const desktop = useDesktop()
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 8, minWidth: 220, maxHeight: 384 })

  useLockBody(open && !desktop)

  useLayoutEffect(() => {
    if (!open || !desktop) return
    const update = () => {
      const anchor = anchorRef.current
      const panel = panelRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const panelWidth = panel?.offsetWidth || Math.max(rect.width, 280)
      let left = align === 'end' ? rect.right - panelWidth : rect.left
      left = Math.min(Math.max(8, left), Math.max(8, window.innerWidth - panelWidth - 8))
      // Prefer dropping down; only flip up when there is clearly more room there, and
      // cap the height to the space we actually have so nothing spills off screen.
      const below = window.innerHeight - rect.bottom - 14
      const above = rect.top - 14
      const flip = below < 260 && above > below
      const maxHeight = Math.max(200, Math.min(384, flip ? above : below))
      setPos({
        top: flip ? Math.max(8, rect.top - 6 - maxHeight) : rect.bottom + 6,
        left,
        minWidth: Math.max(rect.width, 220),
        maxHeight,
      })
    }
    update()
    const frame = window.requestAnimationFrame(update)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, desktop, anchorRef, align])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)

    // Mobile sheet already closes via the backdrop button. Only wire outside-click
    // dismissal on desktop, and defer it so the opening click cannot dismiss immediately.
    let removeOutside: (() => void) | undefined
    const timer = window.setTimeout(() => {
      if (!desktop) return
      const onPointerDown = (event: PointerEvent) => {
        const target = event.target as Node
        if (anchorRef.current?.contains(target) || panelRef.current?.contains(target)) return
        onClose()
      }
      document.addEventListener('pointerdown', onPointerDown)
      removeOutside = () => document.removeEventListener('pointerdown', onPointerDown)
    }, 0)

    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
      removeOutside?.()
    }
  }, [open, onClose, anchorRef, desktop])

  if (!open || typeof document === 'undefined') return null

  const node = desktop ? (
    <div
      ref={panelRef}
      className={cn(
        'fixed z-[80] overflow-y-auto overscroll-contain rounded-md border border-slate-200 bg-white shadow-xl',
        className,
      )}
      style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth, maxHeight: pos.maxHeight }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {children}
    </div>
  ) : (
    <>
      <button type="button" className="fixed inset-0 z-[65] bg-black/40" aria-label="Close" onClick={onClose} />
      <div
        ref={panelRef}
        className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[88dvh] flex-col rounded-t-2xl bg-white shadow-2xl"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="relative shrink-0 border-b border-slate-100 px-4 pb-3 pt-4">
          <span className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200" />
          <div className="flex items-center justify-between gap-3">
            {title ? <p className="text-base font-bold text-naall-navy">{title}</p> : <span />}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-500"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </>
  )

  return createPortal(node, document.body)
}
