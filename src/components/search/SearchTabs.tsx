import { Link, useLocation } from 'react-router-dom'
import { BedDouble, Plane } from 'lucide-react'
import { cn } from '../../lib/cn'

export function SearchTabs() {
  const hotels = useLocation().pathname.startsWith('/hotels')

  return (
    <div className="flex">
      {hotels ? (
        <Link
          to="/"
          className="flex items-center gap-2 rounded-[40px] bg-white px-6 py-4 text-sm font-medium text-slate-800 transition-colors sm:rounded-none sm:rounded-tl-md sm:text-xs"
        >
          <Plane className="size-[18px] sm:size-4" />
          Flights
        </Link>
      ) : (
        <div className="flex items-center gap-2 rounded-[40px] bg-naall-navy px-6 py-4 text-sm font-medium text-white sm:rounded-none sm:rounded-tl-md sm:text-xs">
          <Plane className="size-[18px] sm:size-4" />
          Flights
        </div>
      )}
      {hotels ? (
        <div className="flex items-center gap-2 rounded-[40px] bg-naall-navy px-6 py-4 text-sm font-medium text-white sm:rounded-none sm:rounded-tr-md sm:text-xs">
          <BedDouble className="size-[18px] sm:size-4" />
          Hotels
        </div>
      ) : (
        <Link
          to="/hotels"
          className={cn(
            'flex items-center gap-2 rounded-[40px] bg-white px-6 py-4 text-sm font-medium text-slate-800 transition-colors sm:rounded-none sm:rounded-tr-md sm:text-xs',
          )}
        >
          <BedDouble className="size-[18px] sm:size-4" />
          Hotels
        </Link>
      )}
    </div>
  )
}
