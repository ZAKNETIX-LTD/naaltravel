import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatMoney } from '../../lib/format'
import type { UmrahNights } from '../../types/umrah'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import { useFlash } from '../flash'
import type { DeskUmrahPackage, UmrahTier } from '../types'
import { Badge, Field, PageHeader, Panel, btnGhost, btnPrimary, inputClass } from '../ui'

const emptyPack = (): DeskUmrahPackage => ({
  id: '',
  title: '',
  location: 'Lagos · Makkah · Madinah',
  tier: 'economy',
  price: 0,
  duration: '10 nights',
  nights: 10,
  flightsIncluded: true,
  includes: ['Return flights', 'Umrah visa help'],
  hotelInfo: '',
  description: '',
  image: '/images/destinations/makkah.jpg',
  active: true,
  recommended: false,
  origins: ['LOS', 'ABV', 'KAN', 'PHC'],
  makkahNights: 6,
  madinahNights: 4,
  stars: 3,
})

type Response = { rows: DeskUmrahPackage[]; total: number }

export function UmrahPackagesPage() {
  const table = useTableState()
  const [active, setActive] = useState('')
  const [tier, setTier] = useState('')
  const [editing, setEditing] = useState<DeskUmrahPackage | null>(null)
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)

  const query = useQuery({
    queryKey: ['admin', 'packages', table.q, table.page, table.sort, table.dir, active, tier],
    queryFn: () =>
      api<Response>(
        `/api/admin/packages${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          active,
          tier,
        })}`,
      ),
  })

  const save = useMutation({
    mutationFn: (pack: DeskUmrahPackage) =>
      api('/api/admin/packages', {
        method: 'POST',
        body: JSON.stringify(pack),
      }),
    onSuccess: () => {
      setFlash('Package saved.')
      setEditing(null)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/packages/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setFlash('Package deleted.')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] })
    },
  })

  function onSave(event: FormEvent) {
    event.preventDefault()
    if (!editing) return
    const nights = Number(editing.nights) as UmrahNights
    save.mutate({
      ...editing,
      nights,
      duration: `${nights} nights`,
      stars: editing.tier === 'premium' ? 5 : editing.tier === 'luxury' ? 4 : 3,
      includes: editing.includes.map((item) => item.trim()).filter(Boolean),
    })
  }

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader
        title="Umrah packages"
        hint="Catalogue customers see on /umrah. Inactive packages stay off the website."
        actions={
          <button type="button" className={btnPrimary} onClick={() => setEditing(emptyPack())}>
            New package
          </button>
        }
      />
      {editing ? (
        <Panel className="mb-4">
          <form onSubmit={onSave} className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              <input required value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Location / route">
              <input required value={editing.location} onChange={(event) => setEditing({ ...editing, location: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Tier">
              <select
                value={editing.tier}
                onChange={(event) => setEditing({ ...editing, tier: event.target.value as UmrahTier })}
                className={inputClass}
              >
                <option value="economy">Economy</option>
                <option value="luxury">Luxury</option>
                <option value="premium">Premium</option>
              </select>
            </Field>
            <Field label="Price (NGN, per person quad)">
              <input
                required
                type="number"
                min={0}
                value={editing.price || ''}
                onChange={(event) => setEditing({ ...editing, price: Number(event.target.value) })}
                className={inputClass}
              />
            </Field>
            <Field label="Duration (nights)">
              <select
                value={editing.nights}
                onChange={(event) => setEditing({ ...editing, nights: Number(event.target.value) as UmrahNights })}
                className={inputClass}
              >
                <option value={7}>7</option>
                <option value={10}>10</option>
                <option value={14}>14</option>
                <option value={21}>21</option>
              </select>
            </Field>
            <Field label="Hotel info">
              <input value={editing.hotelInfo} onChange={(event) => setEditing({ ...editing, hotelInfo: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <textarea
                rows={3}
                value={editing.description}
                onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="What’s included (one per line)" className="sm:col-span-2">
              <textarea
                rows={4}
                value={editing.includes.join('\n')}
                onChange={(event) => setEditing({ ...editing, includes: event.target.value.split('\n') })}
                className={inputClass}
              />
            </Field>
            <Field label="Image URL">
              <input value={editing.image} onChange={(event) => setEditing({ ...editing, image: event.target.value })} className={inputClass} />
            </Field>
            <Field label="Or upload image">
              <input
                type="file"
                accept="image/*"
                className={inputClass}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => setEditing({ ...editing, image: String(reader.result) })
                  reader.readAsDataURL(file)
                }}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={editing.flightsIncluded}
                onChange={(event) => setEditing({ ...editing, flightsIncluded: event.target.checked })}
              />
              Flights included
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={editing.active} onChange={(event) => setEditing({ ...editing, active: event.target.checked })} />
              Active on website
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={editing.recommended}
                onChange={(event) => setEditing({ ...editing, recommended: event.target.checked })}
              />
              Recommended
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className={btnPrimary} disabled={save.isPending}>
                Save package
              </button>
              <button type="button" className={btnGhost} onClick={() => setEditing(null)}>
                Cancel
              </button>
              {save.isError ? <p className="text-sm text-red-600">{(save.error as Error).message}</p> : null}
            </div>
          </form>
        </Panel>
      ) : null}
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Search">
            <input value={table.q} onChange={(event) => table.setQ(event.target.value)} placeholder="Title or location" className={inputClass} />
          </Field>
          <Field label="Visibility">
            <select
              value={active}
              onChange={(event) => {
                setActive(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Hidden</option>
            </select>
          </Field>
          <Field label="Tier">
            <select
              value={tier}
              onChange={(event) => {
                setTier(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="economy">Economy</option>
              <option value="luxury">Luxury</option>
              <option value="premium">Premium</option>
            </select>
          </Field>
        </div>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'title',
            header: 'Package',
            sortable: true,
            render: (pack) => (
              <div className="flex gap-3">
                <img src={pack.image} alt="" className="size-12 rounded-lg object-cover" />
                <div>
                  <p className="font-semibold">{pack.title}</p>
                  <p className="text-xs text-slate-500">{pack.location}</p>
                </div>
              </div>
            ),
          },
          {
            key: 'tier',
            header: 'Tier',
            sortable: true,
            render: (pack) => <Badge tone="navy">{pack.tier}</Badge>,
          },
          {
            key: 'price',
            header: 'Price',
            sortable: true,
            render: (pack) => formatMoney(pack.price),
          },
          { key: 'duration', header: 'Duration' },
          {
            key: 'active',
            header: 'Status',
            render: (pack) => (
              <div className="flex flex-wrap gap-1">
                {pack.active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Hidden</Badge>}
                {pack.recommended ? <Badge tone="gold">Recommended</Badge> : null}
              </div>
            ),
          },
          {
            key: 'actions',
            header: '',
            render: (pack) => (
              <div className="flex gap-2">
                <button type="button" className={btnGhost} onClick={() => setEditing(pack)}>
                  Edit
                </button>
                <button type="button" className="min-h-11 rounded-xl px-4 text-sm font-semibold text-red-700" onClick={() => remove.mutate(pack.id)}>
                  Delete
                </button>
              </div>
            ),
          },
        ]}
        rows={rows}
        total={query.data?.total ?? 0}
        page={table.page}
        pageSize={table.pageSize}
        sort={table.sort}
        dir={table.dir}
        loading={query.isFetching}
        error={query.isError ? (query.error as Error).message : undefined}
        empty="No packages yet."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-packages.csv',
            rows.map((pack) => ({
              title: pack.title,
              location: pack.location,
              tier: pack.tier,
              price: pack.price,
              duration: pack.duration,
              active: pack.active,
            })),
          )
        }
      />
    </div>
  )
}
