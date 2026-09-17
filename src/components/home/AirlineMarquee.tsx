import { airlines } from '../../data/airlines'

const social = [
  {
    name: 'Facebook',
    href: 'https://facebook.com',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 fill-current sm:w-7" aria-hidden>
        <path d="M13.5 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2h-2.5v2.8H11V21h2.5Z" />
      </svg>
    ),
  },
  {
    name: 'X',
    href: 'https://x.com',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 fill-current sm:w-7" aria-hidden>
        <path d="M14.7 10.3 22.4 1h-2.2l-6.4 7.6L8.7 1H1.6l8.1 12.1L1.6 23h2.2l7-8.3L15.3 23h7.1L14.7 10.3ZM4.7 2.6h3.3l11.3 18.8h-3.3L4.7 2.6Z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://instagram.com',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 fill-current sm:w-7" aria-hidden>
        <path d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm8 1.8H8A3.2 3.2 0 0 0 4.8 8v8A3.2 3.2 0 0 0 8 19.2h8A3.2 3.2 0 0 0 19.2 16V8A3.2 3.2 0 0 0 16 4.8ZM12 8.4A3.6 3.6 0 1 1 8.4 12 3.6 3.6 0 0 1 12 8.4Zm0 1.8A1.8 1.8 0 1 0 13.8 12 1.8 1.8 0 0 0 12 10.2Zm4.35-3.55a.9.9 0 1 1-.9.9.9.9 0 0 1 .9-.9Z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 fill-current sm:w-7" aria-hidden>
        <path d="M22.5 7.2a3.2 3.2 0 0 0-2.2-2.3C18.5 4.5 12 4.5 12 4.5s-6.5 0-8.3.4A3.2 3.2 0 0 0 1.5 7.2 33 33 0 0 0 1.1 12a33 33 0 0 0 .4 4.8 3.2 3.2 0 0 0 2.2 2.3c1.8.4 8.3.4 8.3.4s6.5 0 8.3-.4a3.2 3.2 0 0 0 2.2-2.3 33 33 0 0 0 .4-4.8 33 33 0 0 0-.4-4.8ZM10 15.5v-7l6 3.5-6 3.5Z" />
      </svg>
    ),
  },
]

export function AirlineMarquee() {
  const row = [...airlines, ...airlines]
  return (
    <section className="overflow-x-clip bg-[#F2F2F2] px-4 py-8 sm:px-5 md:px-12 md:py-10">
      <div className="flex w-full min-w-0 flex-col items-center justify-center gap-6 md:flex-row md:justify-between md:gap-x-4">
        <div className="flex w-full max-w-full items-center justify-center gap-4 rounded-full border border-naall-navy/20 px-4 py-3 sm:w-fit sm:justify-start sm:gap-6 sm:px-7 sm:py-5">
          <p className="shrink-0 text-sm font-medium sm:text-base">Follow us</p>
          <div className="flex items-center gap-3">
            {social.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="text-naall-navy transition-transform duration-300 hover:scale-90"
                aria-label={item.name}
              >
                {item.icon}
              </a>
            ))}
          </div>
        </div>
        <div className="w-full min-w-0 overflow-hidden md:max-w-[67%] md:flex-1">
          <div className="flex w-max animate-marquee items-center gap-12 px-4">
            {row.map((airline, index) => (
              <span
                key={`${airline.code}-${index}`}
                className="text-sm font-semibold tracking-wide whitespace-nowrap text-slate-500"
              >
                {airline.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
