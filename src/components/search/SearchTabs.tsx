import { Link, useLocation } from 'react-router-dom'
import { BedDouble, Plane } from 'lucide-react'
import { cn } from '../../lib/cn'

const tabBase =
  'flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 px-3 py-3 text-sm font-medium sm:min-h-0 sm:flex-none sm:rounded-none sm:gap-2 sm:px-6 sm:py-4 sm:text-xs'

export function SearchTabs() {
  const hotels = useLocation().pathname.startsWith('/hotels')

  return (
    <div className="flex w-full sm:w-auto">
      {hotels ? (
        <Link
          to="/"
          className={cn(tabBase, 'rounded-tl-2xl bg-white text-slate-800 sm:rounded-tl-md')}
        >
          <Plane className="size-4" />
          Flights
        </Link>
      ) : (
        <div className={cn(tabBase, 'rounded-tl-2xl bg-naall-navy text-white sm:rounded-tl-md')}>
          <Plane className="size-4" />
          Flights
        </div>
      )}
      {hotels ? (
        <div className={cn(tabBase, 'rounded-tr-2xl bg-naall-navy text-white sm:rounded-tr-md')}>
          <BedDouble className="size-4" />
          Hotels
        </div>
      ) : (
        <Link
          to="/hotels"
          className={cn(tabBase, 'rounded-tr-2xl bg-white text-slate-800 sm:rounded-tr-md')}
        >
          <BedDouble className="size-4" />
          Hotels
        </Link>
      )}
    </div>
  )
}
