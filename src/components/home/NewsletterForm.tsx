import { useState, type FormEvent } from 'react'
import { cn } from '../../lib/cn'

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [sent, setSent] = useState(false)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSent(true)
  }

  if (sent) {
    return <p className={cn('text-sm', dark ? 'text-naall-gold-light' : 'text-naall-navy')}>You're on the list.</p>
  }

  return (
    <form onSubmit={onSubmit} className="flex min-w-0 gap-2">
      <input
        type="email"
        required
        placeholder="Email address"
        className={cn(
          'min-w-0 flex-1 rounded-xl px-3 py-2.5 text-sm outline-none',
          dark ? 'bg-white/10 text-white placeholder:text-white/50' : 'border border-slate-200 bg-white text-naall-ink',
        )}
      />
      <button
        type="submit"
        className={cn(
          'rounded-xl px-3 py-2.5 text-sm font-bold',
          dark ? 'bg-naall-gold text-naall-deep' : 'bg-naall-navy text-white',
        )}
      >
        Join
      </button>
    </form>
  )
}
