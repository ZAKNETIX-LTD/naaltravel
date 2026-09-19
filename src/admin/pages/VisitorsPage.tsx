import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SlicePie } from '../charts'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatWhen } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { DeskVisitor, VisitorChannel, VisitorSector } from '../types'
import { Badge, Field, PageHeader, StatCard, inputClass } from '../ui'

const sectors: VisitorSector[] = ['flights', 'umrah', 'hotels', 'visa', 'cars', 'holidays', 'site']
const channels: VisitorChannel[] = ['web', 'ios', 'android']

type Response = {
  rows: DeskVisitor[]
  total: number
  summary: {
    visits: number
    web: number
    mobile: number
    withInfo: number
    unique: number
    sectors: { key: string; count: number }[]
    channels: { key: string; count: number }[]
  }
}

export function VisitorsPage() {
  const table = useTableState({ sort: 'at' })
  const [channel, setChannel] = useState('')
  const [identity, setIdentity] = useState('')
  const [sector, setSector] = useState('')
  const [period, setPeriod] = useState('month')

  const query = useQuery({
    queryKey: ['admin', 'visitors', table.q, table.page, table.sort, table.dir, channel, identity, sector, period],
    queryFn: () =>
      api<Response>(
        `/api/admin/visitors${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          channel,
          identity,
          sector,
          period,
        })}`,
      ),
  })

  const summary = query.data?.summary
  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader title="Visitors" hint="Live page views from the public site — Flights vs Umrah vs the rest." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visits" value={String(summary?.visits ?? 0)} />
        <StatCard label="Web vs mobile" value={`${summary?.web ?? 0} / ${summary?.mobile ?? 0}`} hint="Web / iOS+Android" />
        <StatCard
          label="Left contact"
          value={String(summary?.withInfo ?? 0)}
          hint={`${(summary?.visits ?? 0) - (summary?.withInfo ?? 0)} stayed anonymous`}
        />
        <StatCard label="Unique (rough)" value={String(summary?.unique ?? 0)} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SlicePie title="Sectors" data={summary?.sectors ?? []} />
        <SlicePie title="Channels" data={summary?.channels ?? []} />
      </div>
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Field label="Search">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Page, name, email, country"
              className={inputClass}
            />
          </Field>
          <Field label="Channel">
            <select
              value={channel}
              onChange={(event) => {
                setChannel(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              {channels.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Identity">
            <select
              value={identity}
              onChange={(event) => {
                setIdentity(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="guest">Anonymous</option>
              <option value="contact">Left info / logged in</option>
            </select>
          </Field>
          <Field label="Sector">
            <select
              value={sector}
              onChange={(event) => {
                setSector(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              {sectors.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Period">
            <select
              value={period}
              onChange={(event) => {
                setPeriod(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="day">Last day</option>
              <option value="week">Last week</option>
              <option value="month">Last month</option>
            </select>
          </Field>
        </div>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'at',
            header: 'When',
            sortable: true,
            render: (item) => <span className="whitespace-nowrap">{formatWhen(item.at)}</span>,
          },
          { key: 'channel', header: 'Channel', sortable: true },
          {
            key: 'sector',
            header: 'Sector',
            sortable: true,
            render: (item) => <span className="capitalize">{item.sector}</span>,
          },
          { key: 'page', header: 'Page', sortable: true },
          {
            key: 'identity',
            header: 'Identity',
            render: (item) => (
              <div>
                <Badge tone={item.identity === 'guest' ? 'slate' : 'navy'}>{item.identity}</Badge>
                {item.email ? (
                  <p className="mt-1 text-xs text-slate-500">
                    {item.name} · {item.email}
                  </p>
                ) : null}
              </div>
            ),
          },
          { key: 'country', header: 'Country' },
        ]}
        rows={rows}
        total={query.data?.total ?? 0}
        page={table.page}
        pageSize={table.pageSize}
        sort={table.sort}
        dir={table.dir}
        loading={query.isFetching}
        error={query.isError ? (query.error as Error).message : undefined}
        empty="No visits in this window."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-visitors.csv',
            rows.map((item) => ({
              at: item.at,
              channel: item.channel,
              sector: item.sector,
              page: item.page,
              identity: item.identity,
              email: item.email,
              country: item.country,
            })),
          )
        }
      />
    </div>
  )
}
