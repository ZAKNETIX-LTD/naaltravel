import { FlightSearchForm } from '../components/search/FlightSearchForm'
import { AirlineMarquee } from '../components/home/AirlineMarquee'
import { FaqSection } from '../components/home/FaqSection'
import { HoldAndFlyBanner } from '../components/home/HoldAndFlyBanner'
import { HolidayDeals } from '../components/home/HolidayDeals'
import { HomePromo } from '../components/home/HomePromo'
import { TopDeals } from '../components/home/TopDeals'
import { WhyNaall } from '../components/home/WhyNaall'

export function HomePage() {
  return (
    <div>
      <section className="relative">
        <div className="absolute inset-0 overflow-hidden" aria-hidden>
          <img
            src="/images/hero.jpg"
            alt=""
            className="size-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-linear-to-r from-black/35 via-black/10 to-transparent" />
        </div>
        <div className="relative z-10 px-4 pt-6 sm:px-[7%] sm:pt-[5%]">
          <h1 className="text-pretty max-w-full text-[1.35rem] leading-snug font-bold text-white sm:text-xl md:text-3xl">
            Explore the vast scenery of the <span className="text-naall-gold-light">world</span> with us
          </h1>
          <p className="mb-3 mt-1.5 text-sm italic text-white sm:mb-4 sm:mt-2">Start Planning Your Dream Trip Today!</p>
          <FlightSearchForm />
        </div>
      </section>
      <HomePromo />
      <AirlineMarquee />
      <TopDeals />
      <HolidayDeals />
      <HoldAndFlyBanner />
      <WhyNaall />
      <FaqSection />
    </div>
  )
}
