import { SearchTabs } from '../components/search/SearchTabs'

export function HotelsPage() {
  return (
    <div>
      <section className="relative min-h-[70vh] overflow-hidden">
        <img
          src="/images/destinations/dubai.jpg"
          alt=""
          className="absolute inset-0 size-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/25" />
        <div className="relative z-10 px-4 pt-8 sm:px-[7%] sm:pt-[5%]">
          <h1 className="text-pretty max-w-full text-[1.35rem] leading-snug font-bold text-white sm:text-xl md:text-3xl">
            Discover the right <span className="text-naall-gold-light">hotel</span> with us
          </h1>
          <p className="mb-4 mt-2 text-sm italic text-white">Let’s find you the right place for a stay!</p>
          <div className="mx-auto max-w-7xl pb-10 sm:mt-10 sm:pb-14 xl:max-w-full">
            <SearchTabs />
            <div className="-mt-px rounded-b-2xl rounded-tr-none bg-white px-4 py-8 shadow-sm sm:rounded-b-md sm:rounded-tr-md sm:px-7 sm:py-12 md:pl-12 md:pr-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-naall-gold">Coming soon</p>
              <h2 className="mt-3 text-xl font-bold text-naall-navy sm:text-2xl">Hotel rates are next on the NAALL desk.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                Flight search is live. We will not ship a hollow hotel form — rates, visa help and destination stays
                come when we can book them properly.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
