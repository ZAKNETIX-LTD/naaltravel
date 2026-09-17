import { Link } from 'react-router-dom'
import logo from '../../assets/brand/logo.png'
import { brand } from '../../lib/brand'
import { NewsletterForm } from '../home/NewsletterForm'

export function Footer() {
  return (
    <footer className="mt-auto bg-naall-deep text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <img src={logo} alt={brand.name} className="mb-4 h-16 w-auto rounded-xl bg-white p-2" />
          <p className="font-display text-lg italic text-naall-gold-light">{brand.tagline}</p>
          <p className="mt-3 text-sm text-white/70">RC {brand.rc}</p>
        </div>
        <div>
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
              <Link to="/hotels" className="hover:text-white">
                Hotels
              </Link>
            </li>
          </ul>
        </div>
        <div>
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
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-naall-gold">Travel ideas</h2>
          <p className="mb-3 text-sm text-white/75">
            Enter your email and we will send destination deals your way.
          </p>
          <NewsletterForm dark />
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} {brand.name}. All rights reserved.
      </div>
    </footer>
  )
}
