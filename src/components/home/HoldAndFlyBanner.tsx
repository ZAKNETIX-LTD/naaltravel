import { Link } from 'react-router-dom'
import { CalendarClock, ShieldCheck, Wallet } from 'lucide-react'
import { brand } from '../../lib/brand'

const points = [
  {
    icon: Wallet,
    title: '25% to hold the seat',
    copy: `Pay a deposit today. Complete the balance at least ${brand.holdBalanceDays} days before you fly.`,
  },
  {
    icon: ShieldCheck,
    title: 'Refundable fares only',
    copy: 'Promo, non-changeable and non-refundable tickets stay pay-in-full. We will not stretch the rules.',
  },
  {
    icon: CalendarClock,
    title: 'Issued after the deposit',
    copy: 'Your reservation is confirmed when the deposit lands. Tickets go out after the balance is cleared.',
  },
]

export function HoldAndFlyBanner() {
  return (
    <section className="bg-naall-navy text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-naall-gold">{brand.holdAndFly}</p>
          <h2 className="mt-3 font-display text-3xl italic leading-tight sm:text-4xl">Book now. Pay the rest before departure.</h2>
          <p className="mt-4 max-w-xl text-white/80">
            Flexible travel money for Nigeria — without pretending every cheap fare can be split. Eligible refundable
            tickets only.
          </p>
          <Link
            to="/hold-and-fly"
            className="mt-6 inline-flex rounded-full bg-naall-gold px-5 py-2.5 text-sm font-bold text-naall-deep"
          >
            How Hold & Fly works
          </Link>
        </div>
        <div className="grid gap-4">
          {points.map((point) => (
            <div key={point.title} className="flex gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/10">
              <point.icon className="mt-0.5 size-5 text-naall-gold" />
              <div>
                <p className="font-semibold">{point.title}</p>
                <p className="mt-1 text-sm text-white/75">{point.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
