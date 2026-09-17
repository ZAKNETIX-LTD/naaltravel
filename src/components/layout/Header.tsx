import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import logo from '../../assets/brand/logo.png'
import appIcon from '../../assets/brand/app-icon.png'
import { brand } from '../../lib/brand'
import { useSessionStore } from '../../store/sessionStore'
import { FeedbackDialog } from './FeedbackDialog'
import { cn } from '../../lib/cn'

const nav = [
  { to: '/', label: 'Flights' },
  { to: '/hotels', label: 'Hotels' },
  { to: '/hold-and-fly', label: 'Hold & Fly' },
  { to: '/bookings', label: 'Manage My Bookings' },
  { to: '/who-we-are', label: 'Who We Are' },
]

export function Header() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)
  const [menuOpen, setMenuOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 w-full bg-white">
      <div className="mx-auto flex h-20 items-center gap-8 px-4 sm:px-6 lg:px-8">
        <NavLink to="/" className="block shrink-0" onClick={() => setMenuOpen(false)}>
          <img src={appIcon} alt="" className="size-9 rounded-lg lg:hidden" />
          <img src={logo} alt={brand.name} className="hidden h-10 w-auto lg:block" />
        </NavLink>

        <div className="ml-[5%] flex h-full flex-1 items-center justify-end lg:justify-between">
          <nav className="hidden h-full lg:block" aria-label="Primary">
            <ul className="flex h-full items-center justify-center gap-6 text-sm xl:gap-10">
              {nav.map((item) => {
                const active = pathname === item.to || (item.to !== '/' && pathname.startsWith(item.to))
                return (
                  <li
                    key={item.to}
                    className={cn(
                      'flex h-full items-center justify-center border-b-2 transition-colors duration-300',
                      active ? 'border-naall-gold' : 'border-transparent hover:border-naall-gold',
                    )}
                  >
                    <NavLink to={item.to} className="font-medium text-black">
                      {item.label}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-3 text-sm font-medium sm:flex">
              {brand.currency}
              <span className="text-base" aria-label="Nigeria">
                🇳🇬
              </span>
            </span>
            {user ? (
              <button
                type="button"
                onClick={() => logout()}
                className="rounded-md bg-naall-navy px-5 py-2.5 text-sm font-semibold text-white"
              >
                {user.name.split(' ')[0]}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="rounded-md bg-naall-navy px-5 py-2.5 text-sm font-semibold text-white"
              >
                Login
              </button>
            )}
            <button
              type="button"
              className="grid size-10 place-items-center lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Menu"
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </div>
      {menuOpen ? (
        <div className="border-t border-slate-100 px-4 py-3 lg:hidden">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-sm text-slate-700"
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            className="py-2 text-sm text-slate-700"
            onClick={() => {
              setMenuOpen(false)
              setFeedbackOpen(true)
            }}
          >
            Feedback
          </button>
        </div>
      ) : null}
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </header>
  )
}
