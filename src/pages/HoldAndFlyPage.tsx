import { Link } from 'react-router-dom'
import { brand } from '../lib/brand'

export function HoldAndFlyPage() {
  return (
    <div className="mx-auto min-w-0 max-w-3xl px-4 py-12">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-naall-gold">{brand.holdAndFly}</p>
      <h1 className="mt-2 text-3xl font-bold text-naall-navy sm:text-4xl">Reserve the fare. Finish paying before you fly.</h1>
      <p className="mt-4 text-lg leading-8 text-slate-600">
        {brand.holdAndFly} is NAALL’s instalment path for eligible refundable tickets: {brand.holdDepositPercent}%
        deposit now, balance at least {brand.holdBalanceDays} days before departure.
      </p>
      <ol className="mt-8 list-decimal space-y-3 pl-5 text-slate-700">
        <li>Search and select a refundable fare.</li>
        <li>At checkout, switch on {brand.holdAndFly}.</li>
        <li>Pay the deposit. The seat is held to NAALL rules for that fare family.</li>
        <li>Clear the balance at least {brand.holdBalanceDays} days before travel. Tickets are issued after full payment.</li>
      </ol>
      <p className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">
        Promo, non-refundable and non-changeable tickets do not qualify. Changes follow the airline fare rules.
      </p>
      <Link to="/" className="mt-8 inline-flex rounded-full bg-naall-navy px-5 py-2.5 text-sm font-bold text-white">
        Search refundable flights
      </Link>
    </div>
  )
}
