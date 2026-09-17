import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { faqs } from '../../data/faqs'
import { cn } from '../../lib/cn'

export function FaqSection() {
  const [open, setOpen] = useState(0)

  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <h2 className="mb-6 text-center text-2xl font-bold text-naall-navy sm:text-3xl">Questions travellers actually ask</h2>
      <div className="divide-y divide-slate-200 rounded-3xl bg-white ring-1 ring-slate-200">
        {faqs.map((item, index) => (
          <div key={item.q}>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              onClick={() => setOpen(open === index ? -1 : index)}
            >
              <span className="min-w-0 font-semibold text-naall-ink">{item.q}</span>
              <ChevronDown className={cn('size-5 shrink-0 text-naall-navy transition', open === index && 'rotate-180')} />
            </button>
            {open === index ? <p className="px-5 pb-4 text-sm leading-6 text-slate-600">{item.a}</p> : null}
          </div>
        ))}
      </div>
    </section>
  )
}
