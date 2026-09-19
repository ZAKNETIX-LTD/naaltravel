import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, qs } from '../../lib/api'
import { formatWhen } from '../../lib/format'
import { DataTable, useTableState } from '../DataTable'
import { useFlash } from '../flash'
import type { PushAudience, PushSend } from '../types'
import { Field, PageHeader, Panel, StatCard, btnPrimary, inputClass } from '../ui'

type Response = {
  rows: PushSend[]
  total: number
  devices: { reachable: number; promo: number }
}

export function PushAlertsPage() {
  const table = useTableState()
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [screen, setScreen] = useState('')
  const [audience, setAudience] = useState<PushAudience>('promo')
  const [userEmail, setUserEmail] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'push', table.page],
    queryFn: () => api<Response>(`/api/admin/push${qs({ page: table.page, pageSize: table.pageSize })}`),
  })

  const send = useMutation({
    mutationFn: () =>
      api('/api/admin/push', {
        method: 'POST',
        body: JSON.stringify({ title, message, screen, audience, userEmail }),
      }),
    onSuccess: () => {
      setFlash('Push recorded.')
      setTitle('')
      setMessage('')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'push'] })
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    send.mutate()
  }

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader title="Push alerts" hint="Announce deals or ops messages. Reach is the number of registered users until device tokens exist." />
      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label="Reachable accounts" value={String(query.data?.devices.reachable ?? 0)} hint="Registered users" />
        <StatCard label="Promo audience" value={String(query.data?.devices.promo ?? 0)} hint="Same pool until opt-in flags exist" />
      </div>
      <Panel className="mt-4">
        <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input required value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Open screen (optional)">
            <input value={screen} onChange={(event) => setScreen(event.target.value)} placeholder="flights, umrah, bookings…" className={inputClass} />
          </Field>
          <Field label="Message" className="sm:col-span-2">
            <textarea required rows={3} value={message} onChange={(event) => setMessage(event.target.value)} className={inputClass} />
          </Field>
          <Field label="Audience">
            <select value={audience} onChange={(event) => setAudience(event.target.value as PushAudience)} className={inputClass}>
              <option value="all">Everyone with an account</option>
              <option value="promo">Promo audience</option>
              <option value="user">One specific user</option>
            </select>
          </Field>
          {audience === 'user' ? (
            <Field label="User email">
              <input required value={userEmail} onChange={(event) => setUserEmail(event.target.value)} className={inputClass} />
            </Field>
          ) : (
            <div />
          )}
          <button type="submit" className={`${btnPrimary} sm:col-span-2 sm:w-auto`} disabled={send.isPending}>
            Send
          </button>
          {send.isError ? <p className="text-sm text-red-600 sm:col-span-2">{(send.error as Error).message}</p> : null}
        </form>
      </Panel>
      <div className="mt-4">
        <DataTable
          columns={[
            {
              key: 'title',
              header: 'Send',
              render: (item) => (
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-slate-600">{item.message}</p>
                </div>
              ),
            },
            { key: 'audience', header: 'Audience' },
            { key: 'matched', header: 'Matched' },
            {
              key: 'createdAt',
              header: 'When',
              render: (item) => formatWhen(item.at),
            },
          ]}
          rows={rows}
          total={query.data?.total ?? 0}
          page={table.page}
          pageSize={table.pageSize}
          loading={query.isFetching}
          error={query.isError ? (query.error as Error).message : undefined}
          empty="No pushes sent yet."
          onPage={table.setPage}
        />
      </div>
    </div>
  )
}
