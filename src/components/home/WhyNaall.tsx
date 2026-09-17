import { Headset, Landmark, Plane } from 'lucide-react'

const items = [
  {
    icon: Plane,
    title: 'Local and long-haul in one desk',
    copy: 'Lagos, Abuja and Port Harcourt through to London, Dubai, New York and Jeddah.',
  },
  {
    icon: Landmark,
    title: 'A registered Nigerian agency',
    copy: 'NAALL Travels & Tours Ltd, RC 8497262. You are not booking into a nameless widget.',
  },
  {
    icon: Headset,
    title: 'Human support after you pay',
    copy: 'Manage the booking, send feedback, or talk to the desk — the trip does not end at search.',
  },
]

export function WhyNaall() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="mb-8 text-2xl font-bold text-naall-navy sm:text-3xl">Built like a serious OTA. Branded like NAALL.</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {items.map((item) => (
            <article key={item.title} className="rounded-3xl bg-naall-mist p-6">
              <item.icon className="mb-4 size-6 text-naall-gold" />
              <h3 className="text-lg font-bold text-naall-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.copy}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
