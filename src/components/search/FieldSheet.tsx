import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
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
  const [pos, setPos] = useState({ top: 0, left: 8, minWidth: 220 })

  useLockBody(open && !desktop)

  useLayoutEffect(() => {
    if (!open || !desktop) return
    const update = () => {
      const anchor = anchorRef.current
      const panel = panelRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const panelWidth = panel?.offsetWidth || Math.max(rect.width, 280)
      const panelHeight = panel?.offsetHeight || 320
      let left = align === 'end' ? rect.right - panelWidth : rect.left
      left = Math.min(Math.max(8, left), Math.max(8, window.innerWidth - panelWidth - 8))
      let top = rect.bottom + 6
      if (top + panelHeight > window.innerHeight - 8 && rect.top - 6 - panelHeight > 8) {
        top = rect.top - 6 - panelHeight
      }
      setPos({ top, left, minWidth: Math.max(rect.width, 220) })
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
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (anchorRef.current?.contains(target) || panelRef.current?.contains(target)) return
      onClose()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, onClose, anchorRef])

  if (!open || typeof document === 'undefined') return null

  const node = desktop ? (
    <div
      ref={panelRef}
      className={cn(
        'fixed z-[80] max-h-[min(24rem,70vh)] overflow-y-auto rounded-md border border-slate-200 bg-white shadow-xl',
        className,
      )}
      style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth }}
    >
      {children}
    </div>
  ) : (
    <>
      <button type="button" className="fixed inset-0 z-[65] bg-black/40" aria-label="Close" onClick={onClose} />
      <div
        ref={panelRef}
        className="fixed inset-x-0 bottom-0 z-[70] max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl"
      >
        {title ? <p className="mb-3 text-sm font-semibold text-naall-navy">{title}</p> : null}
        {children}
      </div>
    </>
  )

  return createPortal(node, document.body)
}
