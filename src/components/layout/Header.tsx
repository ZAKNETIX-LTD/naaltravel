import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import logo from '../../assets/brand/logo.png'
import { brand } from '../../lib/brand'
import { cn } from '../../lib/cn'
import { useSessionStore } from '../../store/sessionStore'
import { FeedbackDialog } from './FeedbackDialog'

const nav = [
  { to: '/', label: 'Flights' },
  { to: '/umrah', label: 'Umrah packages' },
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
  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  return (
    <header className="sticky top-0 z-50 w-full max-w-[100vw] bg-white pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 w-full min-w-0 items-center gap-2 px-3 sm:h-16 sm:px-6 lg:h-20 lg:gap-8 lg:px-8">
        <NavLink to="/" className="flex min-w-0 shrink-0 items-center" onClick={() => setMenuOpen(false)}>
          <img
            src={logo}
            alt={brand.name}
            className="h-9 w-auto max-w-[7.5rem] object-contain object-left sm:h-10 sm:max-w-[9rem] lg:h-12 lg:max-w-[11rem]"
          />
        </NavLink>

        <nav className="hidden h-full min-w-0 flex-1 lg:ml-[5%] lg:block" aria-label="Primary">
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

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
          <span className="hidden items-center gap-3 text-sm font-medium sm:flex">
            {brand.currency}
            <span className="text-base" aria-label="Nigeria">
              🇳🇬
            </span>
          </span>
          {isAdmin ? (
            <Link
              to="/admin"
              className="hidden min-h-11 items-center rounded-md px-3 py-2 text-xs font-semibold text-naall-navy sm:inline-flex sm:text-sm"
            >
              Admin
            </Link>
          ) : null}
          {user ? (
            <button
              type="button"
              onClick={() => logout()}
              className="min-h-11 rounded-md bg-naall-navy px-3 py-2 text-xs font-semibold whitespace-nowrap text-white sm:min-h-0 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              {user.name.split(' ')[0]}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="min-h-11 rounded-md bg-naall-navy px-3 py-2 text-xs font-semibold whitespace-nowrap text-white sm:min-h-0 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Login
            </button>
          )}
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {menuOpen ? (
        <nav
          className="max-h-[min(70vh,calc(100dvh-3.5rem))] overflow-y-auto border-t border-slate-100 bg-white px-3 py-2 sm:px-6 lg:hidden"
          aria-label="Mobile"
        >
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className="block min-h-11 rounded-xl px-2 py-3 text-sm font-medium text-slate-800"
            >
              {item.label}
            </Link>
          ))}
          {isAdmin ? (
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className="block min-h-11 rounded-xl px-2 py-3 text-sm font-medium text-naall-navy"
            >
              Admin console
            </Link>
          ) : null}
          <p className="flex items-center gap-2 border-t border-slate-100 px-2 py-3 text-sm font-medium text-slate-700">
            {brand.currency}
            <span aria-label="Nigeria">🇳🇬</span>
          </p>
          <button
            type="button"
            className="block w-full rounded-xl px-2 py-3 text-left text-sm font-medium text-slate-800"
            onClick={() => {
              setMenuOpen(false)
              setFeedbackOpen(true)
            }}
          >
            Feedback
          </button>
        </nav>
      ) : null}
      <FeedbackDialog open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </header>
  )
}
