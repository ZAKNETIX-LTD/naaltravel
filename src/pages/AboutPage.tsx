import { brand } from '../lib/brand'

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Who we are</h1>
      <p className="mt-4 text-lg leading-8 text-slate-600">
        {brand.name} (RC {brand.rc}) is a Nigerian travel company built around a simple promise: professional flight
        booking, clear NGN prices, and a desk you can come back to after you pay.
      </p>
      <p className="mt-4 leading-7 text-slate-600">
        We arrange local and international tickets, and we are adding hotels, visa processing assistance and group
        travel without burying the flight product. {brand.holdAndFly} is how we stretch payment on eligible refundable
        fares — not on every promo ticket on the internet.
      </p>
    </div>
  )
}
