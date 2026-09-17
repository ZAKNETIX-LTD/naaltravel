import { brand } from '../lib/brand'

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Privacy policy</h1>
      <p className="mt-6 text-sm leading-7 text-slate-600">
        {brand.name} uses passenger names, contact details and booking data only to fulfil travel arrangements. This
        demo stores search and booking state in your browser. We will not sell that information. A production privacy
        notice will name processors such as payment and GDS partners when they are connected.
      </p>
    </div>
  )
}
