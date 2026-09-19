import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { api } from '../../lib/api'
import type { HomePopup, PromoBanner } from '../../admin/types'

const POPUP_KEY = 'naall-home-popup'

function popupAllowed(dismissHours: number, maxPerDay: number) {
  try {
    const raw = localStorage.getItem(POPUP_KEY)
    const state = raw ? (JSON.parse(raw) as { dismissedAt?: string; shownOn?: string; count?: number }) : {}
    if (state.dismissedAt) {
      const until = new Date(state.dismissedAt).getTime() + dismissHours * 60 * 60 * 1000
      if (Date.now() < until) return false
    }
    const today = new Date().toISOString().slice(0, 10)
    if (state.shownOn === today && (state.count ?? 0) >= maxPerDay) return false
    return true
  } catch {
    return true
  }
}

function markShown() {
  const today = new Date().toISOString().slice(0, 10)
  try {
    const raw = localStorage.getItem(POPUP_KEY)
    const state = raw ? (JSON.parse(raw) as { shownOn?: string; count?: number }) : {}
    const count = state.shownOn === today ? (state.count ?? 0) + 1 : 1
    localStorage.setItem(POPUP_KEY, JSON.stringify({ ...state, shownOn: today, count }))
  } catch {
    /* ignore */
  }
}

function markDismissed() {
  try {
    const raw = localStorage.getItem(POPUP_KEY)
    const state = raw ? JSON.parse(raw) : {}
    localStorage.setItem(POPUP_KEY, JSON.stringify({ ...state, dismissedAt: new Date().toISOString() }))
  } catch {
    /* ignore */
  }
}

export function HomePromo() {
  const query = useQuery({
    queryKey: ['public', 'promo'],
    queryFn: () => api<{ popup: HomePopup; banners: PromoBanner[] }>('/api/promo'),
  })
  const popup = query.data?.popup
  const banners = query.data?.banners ?? []
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const visible = banners.filter((item) => item.visible).sort((a, b) => a.order - b.order)

  useEffect(() => {
    if (!popup?.enabled || !popupAllowed(popup.dismissHours, popup.maxPerDay)) return
    const timer = window.setTimeout(() => {
      setOpen(true)
      markShown()
    }, Math.max(0, popup.delaySeconds) * 1000)
    return () => window.clearTimeout(timer)
  }, [popup])

  useEffect(() => {
    if (visible.length < 2) return
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % visible.length), 6000)
    return () => window.clearInterval(timer)
  }, [visible.length])

  const banner = visible[index]

  return (
    <>
      {banner ? (
        <section className="bg-naall-deep">
          <Link to={banner.link} className="relative block overflow-hidden">
            <img src={banner.image} alt="" className="h-36 w-full object-cover sm:h-44" />
            <div className="absolute inset-0 bg-black/35" />
            <p className="absolute inset-x-4 bottom-4 text-lg font-bold text-white sm:text-2xl">{banner.title}</p>
          </Link>
        </section>
      ) : null}
      {open && popup ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-naall-gold">NAALL</p>
                <h2 className="mt-1 text-xl font-bold text-naall-navy">{popup.title}</h2>
              </div>
              <button
                type="button"
                className="grid size-11 place-items-center"
                aria-label="Dismiss"
                onClick={() => {
                  markDismissed()
                  setOpen(false)
                }}
              >
                <X className="size-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{popup.message}</p>
            {popup.code ? <p className="mt-3 text-sm font-semibold text-naall-navy">Code {popup.code}</p> : null}
            <Link
              to={popup.buttonLink || '/'}
              className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-naall-navy px-4 text-sm font-semibold text-white"
              onClick={() => {
                markDismissed()
                setOpen(false)
              }}
            >
              {popup.buttonText || 'Continue'}
            </Link>
          </div>
        </div>
      ) : null}
    </>
  )
}
