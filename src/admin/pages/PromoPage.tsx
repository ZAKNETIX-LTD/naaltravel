import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useFlash } from '../flash'
import type { HomePopup, PromoBanner } from '../types'
import { Badge, Field, PageHeader, Panel, btnGhost, btnPrimary, inputClass } from '../ui'

const blankPopup: HomePopup = {
  enabled: false,
  title: '',
  message: '',
  code: '',
  buttonText: 'Continue',
  buttonLink: '/',
  dismissHours: 24,
  maxPerDay: 2,
  delaySeconds: 4,
}

export function PromoPage() {
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)
  const popupQuery = useQuery({
    queryKey: ['admin', 'popup'],
    queryFn: () => api<{ popup: HomePopup }>('/api/admin/popup'),
  })
  const bannersQuery = useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: () => api<{ banners: PromoBanner[] }>('/api/admin/banners'),
  })
  const [draft, setDraft] = useState<HomePopup>(blankPopup)
  const [banner, setBanner] = useState<PromoBanner | null>(null)

  useEffect(() => {
    if (popupQuery.data?.popup) setDraft(popupQuery.data.popup)
  }, [popupQuery.data])

  const savePopup = useMutation({
    mutationFn: (popup: HomePopup) => api('/api/admin/popup', { method: 'PUT', body: JSON.stringify(popup) }),
    onSuccess: () => {
      setFlash('Popup saved.')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'popup'] })
    },
  })

  const saveBanner = useMutation({
    mutationFn: (item: PromoBanner) => api('/api/admin/banners', { method: 'POST', body: JSON.stringify(item) }),
    onSuccess: () => {
      setFlash('Banner saved.')
      setBanner(null)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
    },
  })

  const deleteBanner = useMutation({
    mutationFn: (id: string) => api(`/api/admin/banners/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setFlash('Banner removed.')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
    },
  })

  const banners = bannersQuery.data?.banners ?? []

  return (
    <div>
      <PageHeader title="Promo" hint="Home popup and sliding banners — campaigns without a code change." />
      <Panel>
        <h2 className="text-sm font-bold text-naall-navy">Home popup</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
            <input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
            Show on the public home page
          </label>
          <Field label="Title">
            <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={inputClass} />
          </Field>
          <Field label="Promo code">
            <input value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} className={inputClass} />
          </Field>
          <Field label="Message" className="sm:col-span-2">
            <textarea rows={3} value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} className={inputClass} />
          </Field>
          <Field label="Button text">
            <input value={draft.buttonText} onChange={(event) => setDraft({ ...draft, buttonText: event.target.value })} className={inputClass} />
          </Field>
          <Field label="Button link">
            <input value={draft.buttonLink} onChange={(event) => setDraft({ ...draft, buttonLink: event.target.value })} className={inputClass} />
          </Field>
          <Field label="Dismiss hours">
            <input
              type="number"
              min={1}
              value={draft.dismissHours}
              onChange={(event) => setDraft({ ...draft, dismissHours: Number(event.target.value) })}
              className={inputClass}
            />
          </Field>
          <Field label="Max times per day">
            <input
              type="number"
              min={1}
              value={draft.maxPerDay}
              onChange={(event) => setDraft({ ...draft, maxPerDay: Number(event.target.value) })}
              className={inputClass}
            />
          </Field>
          <Field label="Delay before it appears (seconds)">
            <input
              type="number"
              min={0}
              value={draft.delaySeconds}
              onChange={(event) => setDraft({ ...draft, delaySeconds: Number(event.target.value) })}
              className={inputClass}
            />
          </Field>
        </div>
        <button type="button" className={`${btnPrimary} mt-4`} onClick={() => savePopup.mutate(draft)}>
          Save popup
        </button>
      </Panel>

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-naall-navy">Carousel / banner ads</h2>
        <button
          type="button"
          className={btnPrimary}
          onClick={() =>
            setBanner({
              id: '',
              title: '',
              image: '/images/destinations/dubai.jpg',
              link: '/',
              visible: true,
              order: banners.length + 1,
            })
          }
        >
          Add banner
        </button>
      </div>
      {banner ? (
        <Panel className="mt-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <input value={banner.title} onChange={(event) => setBanner({ ...banner, title: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Link">
              <input value={banner.link} onChange={(event) => setBanner({ ...banner, link: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Image URL">
              <input value={banner.image} onChange={(event) => setBanner({ ...banner, image: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Upload">
              <input
                type="file"
                accept="image/*"
                className={inputClass}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => setBanner({ ...banner, image: String(reader.result) })
                  reader.readAsDataURL(file)
                }}
              />
            </Field>
            <Field label="Order">
              <input
                type="number"
                value={banner.order}
                onChange={(event) => setBanner({ ...banner, order: Number(event.target.value) })}
                className={inputClass}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={banner.visible} onChange={(event) => setBanner({ ...banner, visible: event.target.checked })} />
              Visible
            </label>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" className={btnPrimary} onClick={() => saveBanner.mutate(banner)}>
              Save banner
            </button>
            <button type="button" className={btnGhost} onClick={() => setBanner(null)}>
              Cancel
            </button>
          </div>
        </Panel>
      ) : null}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {[...banners].sort((a, b) => a.order - b.order).map((item) => (
          <Panel key={item.id}>
            <img src={item.image} alt="" className="h-28 w-full rounded-xl object-cover" />
            <div className="mt-3 flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-slate-500">{item.link}</p>
              </div>
              {item.visible ? <Badge tone="green">Shown</Badge> : <Badge>Hidden</Badge>}
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" className={btnGhost} onClick={() => setBanner(item)}>
                Edit
              </button>
              <button type="button" className="min-h-11 px-3 text-sm font-semibold text-red-700" onClick={() => deleteBanner.mutate(item.id)}>
                Remove
              </button>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  )
}
