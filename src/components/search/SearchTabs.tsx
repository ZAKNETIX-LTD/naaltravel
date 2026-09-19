import { Link, useLocation } from 'react-router-dom'
import { Mosque, Plane } from 'lucide-react'
import { cn } from '../../lib/cn'

const tabBase =
  'flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 px-2 py-3 text-xs font-medium sm:min-h-0 sm:flex-none sm:gap-2 sm:px-6 sm:py-4'

export function SearchTabs() {
  const umrah = useLocation().pathname.startsWith('/umrah')

  return (
    <div className="flex w-full sm:w-auto">
      {umrah ? (
        <Link
          to="/"
          className={cn(tabBase, 'rounded-tl-2xl bg-white text-slate-800 sm:rounded-tl-md')}
        >
          <Plane className="size-3.5 shrink-0 sm:size-4" />
          Flights
        </Link>
      ) : (
        <div className={cn(tabBase, 'rounded-tl-2xl bg-naall-navy text-white sm:rounded-tl-md')}>
          <Plane className="size-3.5 shrink-0 sm:size-4" />
          Flights
        </div>
      )}
      {umrah ? (
        <div className={cn(tabBase, 'rounded-tr-2xl bg-naall-navy text-white sm:rounded-tr-md')}>
          <Mosque className="hidden size-4 sm:block" />
          <span>
            Umrah<span className="hidden sm:inline"> packages</span>
          </span>
        </div>
      ) : (
        <Link
          to="/umrah"
          className={cn(tabBase, 'rounded-tr-2xl bg-white text-slate-800 sm:rounded-tr-md')}
        >
          <Mosque className="hidden size-4 sm:block" />
          <span>
            Umrah<span className="hidden sm:inline"> packages</span>
          </span>
        </Link>
      )}
    </div>
  )
}
