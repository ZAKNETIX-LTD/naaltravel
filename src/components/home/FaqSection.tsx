import { faqs } from '../../data/faqs'

function GoldMark() {
  return (
    <svg viewBox="0 0 23 26" className="mt-1 size-[15px] shrink-0 fill-naall-gold md:mt-1.5 2xl:size-[30px]" aria-hidden>
      <path d="M23 13 0.5 25.99V0.01L23 13Z" />
    </svg>
  )
}

export function FaqSection() {
  return (
    <section className="w-full px-[30px] py-12 md:mx-auto md:w-[90%] md:px-0 md:py-16">
      <div className="text-center">
        <h2 className="mb-1 text-2xl font-bold text-naall-navy md:text-3xl md:font-extrabold xl:text-[40px]">
          Frequently asked questions
        </h2>
        <p className="text-xs font-bold text-slate-600 md:text-sm lg:text-xl">
          You&apos;ve got questions. The desk has answers.
        </p>
      </div>
      <ul className="mt-6 md:mt-8">
        {faqs.map((item) => (
          <li key={item.q} className="my-4 flex flex-col md:my-6">
            <div className="flex items-start gap-4">
              <GoldMark />
              <div className="min-w-0">
                <h3 className="text-base font-bold text-naall-ink md:text-2xl lg:text-3xl">{item.q}</h3>
                <p className="mt-2 text-xs leading-5 text-slate-600 md:mt-4 md:text-base md:leading-7 lg:text-xl">
                  {item.a}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
