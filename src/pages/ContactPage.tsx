import { useState, type FormEvent } from 'react'
import { brand } from '../lib/brand'

export function ContactPage() {
  const [sent, setSent] = useState(false)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSent(true)
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Contact us</h1>
      <p className="mt-3 text-slate-600">
        Write the {brand.shortName} desk. This demo stores the message on-screen until a live mailbox is connected.
      </p>
      {sent ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-naall-navy shadow-sm ring-1 ring-slate-200">
          Received. We will reply from the agency desk.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <input required placeholder="Name" className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3" />
          <input required type="email" placeholder="Email" className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3" />
          <textarea required rows={5} placeholder="How can we help?" className="w-full rounded-xl border border-slate-200 px-3 py-3" />
          <button type="submit" className="min-h-11 w-full rounded-xl bg-naall-navy px-5 py-3 text-sm font-bold text-white sm:w-auto">
            Send
          </button>
        </form>
      )}
    </div>
  )
}
