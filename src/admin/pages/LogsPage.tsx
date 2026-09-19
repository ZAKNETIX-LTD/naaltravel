import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatWhen } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { DeskLog } from '../types'
import { Badge, Field, PageHeader, inputClass } from '../ui'

type Response = { rows: DeskLog[]; total: number }

export function LogsPage() {
  const table = useTableState()
  const [type, setType] = useState('')
  const [severity, setSeverity] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'logs', table.q, table.page, table.sort, table.dir, type, severity],
    queryFn: () =>
      api<Response>(
        `/api/admin/logs${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          type,
          severity,
        })}`,
      ),
  })

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader title="Logs" hint="Who did what — logins, booking actions, payments, system notes." />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Type">
            <select
              value={type}
              onChange={(event) => {
                setType(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="login">login</option>
              <option value="booking">booking</option>
              <option value="payment">payment</option>
              <option value="system">system</option>
              <option value="admin">admin</option>
            </select>
          </Field>
          <Field label="Severity">
            <select
              value={severity}
              onChange={(event) => {
                setSeverity(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="info">info</option>
              <option value="warn">warn</option>
              <option value="error">error</option>
            </select>
          </Field>
          <Field label="Search">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Message or actor"
              className={inputClass}
            />
          </Field>
        </div>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'createdAt',
            header: 'When',
            sortable: true,
            render: (item) => <span className="whitespace-nowrap">{formatWhen(item.at || item.createdAt)}</span>,
          },
          { key: 'type', header: 'Type', sortable: true },
          {
            key: 'severity',
            header: 'Severity',
            render: (item) => (
              <Badge tone={item.severity === 'error' ? 'red' : item.severity === 'warn' ? 'gold' : 'slate'}>
                {item.severity}
              </Badge>
            ),
          },
          {
            key: 'message',
            header: 'Message',
            render: (item) => (
              <div>
                {item.message}
                <p className="text-xs text-slate-500">{item.actor}</p>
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
        empty="No log lines match."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-logs.csv',
            rows.map((item) => ({
              at: item.at,
              type: item.type,
              severity: item.severity,
              actor: item.actor,
              message: item.message,
            })),
          )
        }
      />
    </div>
  )
}
