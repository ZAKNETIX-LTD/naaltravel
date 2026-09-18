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
      <div className="mx-auto w-full px-4 py-14 sm:px-6 md:w-[90%] md:px-0 md:py-16">
        <h2 className="text-2xl font-bold text-naall-navy sm:text-3xl xl:text-[40px]">Why book with NAALL</h2>
        <p className="mt-2 text-sm font-semibold text-slate-600 md:mt-3 md:text-lg">
          A registered desk for local and long-haul tickets.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 md:mt-10 md:grid-cols-3 md:gap-6">
          {items.map((item, index) => (
            <article key={item.title} className="rounded-[10px] bg-[#f4f4f5] px-6 py-7 md:px-7 md:py-8">
              <p className="text-sm font-bold text-naall-gold">0{index + 1}</p>
              <div className="mt-4 grid size-11 place-items-center rounded-xl bg-naall-navy text-naall-gold">
                <item.icon className="size-5" strokeWidth={2} />
              </div>
              <h3 className="mt-5 text-lg font-bold text-naall-ink md:text-xl">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 md:text-[15px] md:leading-7">{item.copy}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
