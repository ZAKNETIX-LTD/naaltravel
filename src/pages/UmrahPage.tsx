import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, format } from 'date-fns'
import { Star } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { deskPackageToPublic } from '../admin/packages'
import type { DeskUmrahPackage } from '../admin/types'
import { UmrahSearchForm } from '../components/search/UmrahSearchForm'
import { api } from '../lib/api'
import { airportByCode } from '../data/airports'
import { filterUmrahPackages, packagePrice, umrahRooms } from '../data/umrah'
import { formatDealDate, formatMoney, passengerTotal } from '../lib/format'
import type { UmrahSearch } from '../types/umrah'

const defaultFrom = airportByCode('LOS')!

function defaultSearch(): UmrahSearch {
  return {
    from: defaultFrom,
    nights: 10,
    departDate: format(addDays(new Date(), 45), 'yyyy-MM-dd'),
    room: 'quad',
    passengers: { adults: 1, children: 0, infants: 0 },
  }
}

export function UmrahPage() {
  const packagesQuery = useQuery({
    queryKey: ['public', 'packages'],
    queryFn: () => api<{ packages: DeskUmrahPackage[] }>('/api/packages'),
  })
  const [search, setSearch] = useState<UmrahSearch>(defaultSearch)
  const [applied, setApplied] = useState<UmrahSearch>(defaultSearch)
  const [filtered, setFiltered] = useState(false)
  const resultsRef = useRef<HTMLElement>(null)
  const catalogue = useMemo(
    () => (packagesQuery.data?.packages ?? []).map(deskPackageToPublic),
    [packagesQuery.data],
  )
  const packages = useMemo(
    () => (filtered ? filterUmrahPackages(applied, catalogue) : catalogue),
    [applied, filtered, catalogue],
  )
  const travellers = passengerTotal(applied.passengers)
  const roomHint = umrahRooms.find((room) => room.id === applied.room)?.hint
  const exactNights = packages.some((pack) => pack.nights === applied.nights)

  return (
    <div>
      <section className="relative overflow-hidden">
        <img
          src="/images/destinations/makkah.jpg"
          alt=""
          className="absolute inset-0 size-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-linear-to-r from-black/45 via-black/20 to-transparent" />
        <div className="relative z-10 px-4 pt-6 sm:px-[7%] sm:pt-[5%]">
          <h1 className="text-pretty max-w-full text-[1.35rem] leading-snug font-bold text-white sm:text-xl md:text-3xl">
            Begin your <span className="text-naall-gold-light">Umrah</span> with us
          </h1>
          <p className="mb-3 mt-1.5 text-sm italic text-white sm:mb-4 sm:mt-2">
            Flights, visa help and Haramain hotels in one NAALL package.
          </p>
          <UmrahSearchForm
            search={search}
            onChange={(patch) => setSearch((current) => ({ ...current, ...patch }))}
            onSubmit={() => {
              setApplied(search)
              setFiltered(true)
              window.requestAnimationFrame(() => {
                resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              })
            }}
          />
        </div>
      </section>

      <section ref={resultsRef} className="bg-[#f4f4f5] pb-16">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-naall-gold">NAALL desk</p>
          <h2 className="mt-2 text-2xl font-bold text-naall-navy sm:text-3xl">Umrah packages</h2>
          {!filtered ? (
            <p className="mt-2 text-sm text-slate-600">
              Out of {applied.from.city}. Pick dates and tap Find Packages to narrow the desk list.
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              Out of {applied.from.city} · {applied.nights} nights · {roomHint} · leaving {formatDealDate(applied.departDate)}
            </p>
          )}
          {filtered && !exactNights ? (
            <p className="mt-3 text-sm text-slate-600">
              No {applied.nights}-night pack on this desk yet — these are the stays we can work from.
            </p>
          ) : null}
          {packagesQuery.isError ? (
            <p className="mt-4 text-sm text-red-600">{(packagesQuery.error as Error).message}</p>
          ) : null}
          {packagesQuery.isLoading ? <p className="mt-6 text-sm text-slate-500">Loading packages…</p> : null}
          {!packagesQuery.isLoading && packages.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No Umrah packages are published yet.</p>
          ) : null}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {packages.map((pack) => {
              const perPerson = packagePrice(pack, applied.room)
              return (
                <article
                  key={pack.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200"
                >
                  <img src={pack.image} alt="" className="h-44 w-full object-cover sm:h-48" />
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-naall-ink">{pack.name}</h3>
                        <p className="mt-1 text-sm text-slate-600">{pack.kind}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-naall-navy">
                        {pack.stars}
                        <Star className="size-3.5 fill-naall-gold text-naall-gold" />
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600">
                      {pack.makkahNights} nights Makkah · {pack.madinahNights} nights Madinah
                    </p>
                    <ul className="mt-3 space-y-1 text-sm text-slate-600">
                      {pack.includes.map((item) => (
                        <li key={item}>· {item}</li>
                      ))}
                    </ul>
                    <p className="mt-4 text-xs text-slate-500">From / person</p>
                    <p className="text-2xl font-bold text-naall-navy">{formatMoney(perPerson)}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatMoney(perPerson * travellers)} for {travellers}{' '}
                      {travellers === 1 ? 'traveller' : 'travellers'}
                    </p>
                    <Link
                      to={`/contact?package=${pack.id}`}
                      className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-naall-navy px-4 py-3 text-sm font-semibold text-white hover:bg-naall-deep sm:w-auto"
                    >
                      Request this package
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
