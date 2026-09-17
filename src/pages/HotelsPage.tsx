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
        <div className="relative z-10 px-[30px] pt-10 sm:px-[7%] sm:pt-[5%]">
          <h1 className="text-xl font-bold text-white md:text-3xl">
            Discover the right <span className="text-naall-gold-light">hotel</span> with us
          </h1>
          <p className="mb-4 mt-2 text-sm italic text-white">Let’s find you the right place for a stay!</p>
          <div className="mx-auto max-w-7xl pb-14 sm:mt-10 xl:max-w-full">
            <SearchTabs />
            <div className="-mt-px rounded-b-md rounded-tr-md bg-white px-7 py-12 shadow-sm md:pl-12 md:pr-7">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-naall-gold">Coming soon</p>
              <h2 className="mt-3 text-2xl font-bold text-naall-navy">Hotel rates are next on the NAALL desk.</h2>
              <p className="mt-3 max-w-xl text-sm text-slate-600">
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
