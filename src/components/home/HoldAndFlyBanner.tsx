import { Link } from 'react-router-dom'
import logo from '../../assets/brand/logo-clear.png'
import { brand } from '../../lib/brand'

const headline = 'Hold the seat. Pay the rest later.'

export function HoldAndFlyBanner() {
  return (
    <section className="relative overflow-hidden bg-naall-gold px-[30px] py-10 md:h-[90vh] md:max-h-[45rem] md:bg-transparent md:px-0 md:py-0">
      <div className="absolute inset-0 hidden md:grid md:grid-cols-2" aria-hidden>
        <div className="bg-naall-gold" />
        <img
          src="/images/destinations/newyork.jpg"
          alt=""
          className="h-full w-full object-cover object-[center_30%]"
        />
      </div>
      <img
        src="/images/hold-traveler.png?v=2"
        alt=""
        className="pointer-events-none absolute bottom-0 left-1/2 z-10 hidden h-full w-auto max-w-none -translate-x-1/2 object-contain object-bottom md:block"
      />

      <img
        src={logo}
        alt={brand.name}
        className="absolute top-[7%] left-[5%] z-30 hidden h-auto max-h-[5.5rem] w-auto max-w-[12rem] object-contain object-left md:block"
      />

      <div className="relative z-20 md:flex md:h-full md:items-center md:justify-start md:px-20">
        <div>
          <img
            src={logo}
            alt={brand.name}
            className="mb-5 mt-2 h-auto w-28 max-w-[40vw] object-contain object-left md:hidden"
          />
          <h2 className="text-[28px] font-bold text-naall-deep sm:text-3xl md:hidden">{headline}</h2>
          <h2 className="relative hidden font-bold whitespace-nowrap md:block md:text-[3.75vw] lg:text-[4vw] xl:text-[4.25vw]">
            <span className="invisible">{headline}</span>
            <span
              aria-hidden
              className="absolute inset-0 text-naall-deep [clip-path:inset(0_calc(100%-(50vw-5rem))_0_0)]"
            >
              {headline}
            </span>
            <span
              aria-hidden
              className="absolute inset-0 text-white [clip-path:inset(0_0_0_calc(50vw-5rem))]"
            >
              {headline}
            </span>
          </h2>
          <p className="mt-2 mb-4 w-full text-sm leading-6 text-naall-deep md:mt-6 md:mb-7 md:max-w-[40%] md:text-base md:leading-7">
            Book now, settle later. {brand.holdAndFly} is {brand.holdDepositPercent}% on eligible refundable tickets —
            the balance at least {brand.holdBalanceDays} days before departure. Spread the cost without tying up the
            whole fare on day one.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex w-full rounded-lg bg-naall-navy px-5 py-3 text-sm font-semibold text-white hover:bg-naall-deep md:w-auto md:px-10 md:py-4"
          >
            Search flights
          </Link>
        </div>
      </div>
    </section>
  )
}
