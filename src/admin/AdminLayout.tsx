import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Banknote,
  BarChart3,
  Bell,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Megaphone,
  MoonStar,
  Percent,
  Plane,
  RefreshCw,
  ScrollText,
  Undo2,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import logo from '../assets/brand/logo.png'
import { brand } from '../lib/brand'
import { cn } from '../lib/cn'
import { useSessionStore } from '../store/sessionStore'
import { useFlash } from './flash'

const groups = [
  {
    label: 'Operations',
    items: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/queue', label: 'Work queue', icon: ListChecks },
      { to: '/admin/bookings', label: 'Bookings', icon: Plane },
      { to: '/admin/departures', label: 'Departures', icon: CalendarDays },
      { to: '/admin/refunds', label: 'Refunds', icon: Undo2 },
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
      { to: '/admin/unpaid', label: 'Unpaid & leads', icon: Wallet },
      { to: '/admin/paystack', label: 'Paystack', icon: Banknote },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/visitors', label: 'Visitors', icon: Activity },
      { to: '/admin/logs', label: 'Logs', icon: ScrollText },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/umrah', label: 'Umrah packages', icon: MoonStar },
      { to: '/admin/enquiries', label: 'Umrah enquiries', icon: ClipboardList },
      { to: '/admin/promo', label: 'Promo', icon: Megaphone },
      { to: '/admin/push', label: 'Push alerts', icon: Bell },
    ],
  },
  {
    label: 'Pricing',
    items: [
      { to: '/admin/commission', label: 'Commission', icon: Percent },
    ],
  },
]

export function AdminLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useSessionStore((state) => state.user)
  const logout = useSessionStore((state) => state.logout)
  const flash = useFlash((state) => state.message)
  const clearFlash = useFlash((state) => state.clearFlash)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => clearFlash(), 4000)
    return () => window.clearTimeout(timer)
  }, [flash, clearFlash])

  function onLogout() {
    logout()
    navigate('/login')
  }

  const nav = (
    <nav className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-white/40">{group.label}</p>
          <ul className="mt-2 space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium',
                      isActive ? 'bg-white/10 text-naall-gold-light' : 'text-white/80 hover:bg-white/5 hover:text-white',
                    )
                  }
                >
                  <item.icon className="size-4 shrink-0" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-svh max-w-[100vw] bg-naall-mist">
      <aside className="hidden w-64 shrink-0 flex-col bg-naall-deep lg:flex">
        <div className="border-b border-white/10 px-4 py-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-naall-gold">Admin console</p>
          <p className="mt-1 text-sm font-semibold text-white">{brand.shortName}</p>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">{nav}</div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[min(18rem,88vw)] flex-col bg-naall-deep">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <p className="text-sm font-semibold text-white">Admin</p>
              <button type="button" className="grid size-11 place-items-center text-white" onClick={() => setOpen(false)} aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">{nav}</div>
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:h-16 sm:px-5">
          <button
            type="button"
            className="grid size-11 place-items-center lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <img src={logo} alt="" className="hidden h-10 w-auto max-w-[10rem] object-contain object-left sm:block" />
          <p className="truncate text-sm font-medium text-slate-600">{user?.name}</p>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className="hidden min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-naall-navy hover:bg-slate-50 sm:inline-flex"
              onClick={() => {
                void queryClient.invalidateQueries()
                useFlash.getState().setFlash('Desk data refreshed.')
              }}
            >
              <RefreshCw className="size-4" />
              Refresh
            </button>
            <Link to="/" className="min-h-11 rounded-xl px-3 py-2 text-sm font-medium text-naall-navy hover:bg-slate-50">
              Website
            </Link>
            <button type="button" onClick={onLogout} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-naall-navy px-3 text-sm font-semibold text-white">
              <LogOut className="size-4" />
              Log out
            </button>
          </div>
        </header>
        {flash ? (
          <p className="bg-naall-navy px-4 py-2 text-sm font-medium text-white">{flash}</p>
        ) : null}
        <main className="flex-1 overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8">
          <Outlet />
        </main>
        <p className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-[11px] text-slate-400">
          {brand.name} desk · RC {brand.rc}
        </p>
      </div>
    </div>
  )
}
