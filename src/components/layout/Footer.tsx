import { Link } from 'react-router-dom'
import logo from '../../assets/brand/logo.png'
import { brand } from '../../lib/brand'
import { NewsletterForm } from '../home/NewsletterForm'

export function Footer() {
  return (
    <footer className="mt-auto bg-naall-deep text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr] lg:gap-10 lg:py-12">
        <div className="col-span-2 min-w-0 lg:col-span-1">
          <img
            src={logo}
            alt={brand.name}
            className="mb-4 h-14 w-auto max-w-[12rem] rounded-xl bg-white object-contain object-left p-2 sm:h-16 sm:max-w-[14rem]"
          />
          <p className="font-display text-lg italic text-naall-gold-light">{brand.tagline}</p>
          <p className="mt-3 text-sm text-white/70">RC {brand.rc}</p>
        </div>
        <div className="min-w-0">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-naall-gold">Book</h2>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <Link to="/" className="hover:text-white">
                Search flights
              </Link>
            </li>
            <li>
              <Link to="/hold-and-fly" className="hover:text-white">
                {brand.holdAndFly}
              </Link>
            </li>
            <li>
              <Link to="/bookings" className="hover:text-white">
                Manage booking
              </Link>
            </li>
            <li>
              <Link to="/umrah" className="hover:text-white">
                Umrah packages
              </Link>
            </li>
          </ul>
        </div>
        <div className="min-w-0">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-naall-gold">Company</h2>
          <ul className="space-y-2 text-sm text-white/80">
            <li>
              <Link to="/who-we-are" className="hover:text-white">
                Who we are
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white">
                Contact us
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-white">
                Terms & conditions
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-white">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link to="/delete-account" className="hover:text-white">
                Delete account
              </Link>
            </li>
          </ul>
        </div>
        <div className="col-span-2 min-w-0 lg:col-span-1">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-naall-gold">Travel ideas</h2>
          <p className="mb-3 text-sm text-white/75">
            Enter your email and we will send destination deals your way.
          </p>
          <NewsletterForm dark />
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-white/50">
        © {new Date().getFullYear()} {brand.name}. All rights reserved.
      </div>
    </footer>
  )
}
