import { brand } from '../lib/brand'

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Terms & conditions</h1>
      <div className="mt-6 space-y-4 text-sm leading-7 text-slate-600">
        <p>
          Bookings made through {brand.name} are subject to airline fare rules. Sample itineraries on this website are
          for product demonstration until live inventory is connected.
        </p>
        <p>
          {brand.holdAndFly}: a {brand.holdDepositPercent}% deposit may be offered on refundable tickets only. The
          remaining balance is due at least {brand.holdBalanceDays} days before departure. Tickets are issued after
          full payment is confirmed.
        </p>
        <p>Changes, refunds and no-shows follow the operating carrier’s conditions of carriage.</p>
      </div>
    </div>
  )
}
