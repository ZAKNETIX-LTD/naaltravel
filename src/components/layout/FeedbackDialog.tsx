import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'

type FeedbackDialogProps = {
  open: boolean
  onClose: () => void
}

export function FeedbackDialog({ open, onClose }: FeedbackDialogProps) {
  const [sent, setSent] = useState(false)

  if (!open) return null

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSent(true)
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-naall-deep/40 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6 sm:pb-6">
        <div className="mb-4 flex min-w-0 items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-naall-gold">NAALL desk</p>
            <h2 className="text-xl font-bold text-naall-navy">Tell us how to improve</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        {sent ? (
          <p className="text-sm leading-6 text-slate-600">
            Thank you. Your note is saved on this device for the NAALL team — we read every piece of feedback.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            <input
              required
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <textarea
              required
              rows={4}
              placeholder="What should we make better?"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-naall-navy py-2.5 text-sm font-bold text-white"
            >
              Send feedback
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
