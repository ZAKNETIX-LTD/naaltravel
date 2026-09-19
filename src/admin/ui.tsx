import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import type { BookingStatus, PaymentStatus, RefundStatus } from './types'

export function PageHeader({
  title,
  hint,
  actions,
}: {
  title: string
  hint: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-naall-navy sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{hint}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-naall-gold">{label}</p>
      <p className="mt-2 text-2xl font-bold text-naall-navy sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </article>
  )
}

export function Badge({
  children,
  tone = 'slate',
}: {
  children: ReactNode
  tone?: 'slate' | 'green' | 'gold' | 'red' | 'navy'
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-50 text-emerald-800',
    gold: 'bg-amber-50 text-amber-800',
    red: 'bg-red-50 text-red-700',
    navy: 'bg-naall-navy/10 text-naall-navy',
  }
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold', tones[tone])}>
      {children}
    </span>
  )
}

export function bookingTone(status: BookingStatus) {
  if (status === 'ticketed' || status === 'confirmed') return 'green' as const
  if (status === 'failed' || status === 'cancelled') return 'red' as const
  if (status === 'pending') return 'gold' as const
  return 'slate' as const
}

export function paymentTone(status: PaymentStatus) {
  if (status === 'paid') return 'green' as const
  if (status === 'failed') return 'red' as const
  if (status === 'abandoned' || status === 'unpaid') return 'gold' as const
  return 'slate' as const
}

export function refundTone(status: RefundStatus) {
  if (status === 'refunded' || status === 'voided') return 'navy' as const
  if (status === 'requested') return 'gold' as const
  return 'slate' as const
}

export function Field({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('block text-sm font-medium text-slate-600', className)}>
      {label}
      <div className="mt-1">{children}</div>
    </label>
  )
}

export const inputClass =
  'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-naall-ink'

export const btnPrimary =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-naall-navy px-4 py-2 text-sm font-semibold text-white hover:bg-naall-deep'

export const btnGhost =
  'inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-naall-navy hover:bg-slate-50'

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5', className)}>{children}</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-10 text-center text-sm text-slate-500">{children}</p>
}
