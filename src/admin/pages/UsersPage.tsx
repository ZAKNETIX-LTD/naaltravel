import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatDate, formatMoney, formatWhen } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import type { DeskUser } from '../types'
import { Badge, Empty, Field, PageHeader, Panel, btnGhost, inputClass } from '../ui'

type ListResponse = {
  rows: (DeskUser & { phone?: string; bookingCount: number })[]
  total: number
}

type DetailResponse = {
  user: DeskUser & { phone?: string }
  bookings: {
    id: string
    reference: string
    route: string
    amount: number
    status: string
    createdAt: string
  }[]
}

export function UsersPage() {
  const table = useTableState({ sort: 'createdAt' })
  const [role, setRole] = useState('')
  const [joined, setJoined] = useState('')
  const [openId, setOpenId] = useState('')

  const query = useQuery({
    queryKey: ['admin', 'users', table.q, table.page, table.sort, table.dir, role, joined],
    queryFn: () =>
      api<ListResponse>(
        `/api/admin/users${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort === 'name' ? 'firstname' : table.sort === 'joinedAt' ? 'createdAt' : table.sort,
          dir: table.dir,
          role,
          joined,
        })}`,
      ),
  })

  const detail = useQuery({
    queryKey: ['admin', 'user', openId],
    queryFn: () => api<DetailResponse>(`/api/admin/users/${openId}`),
    enabled: Boolean(openId),
  })

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader
        title="Users"
        hint="Everyone who registered on the website. Search, filter, sort, export, and open their bookings."
      />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Search">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Name or email"
              className={inputClass}
            />
          </Field>
          <Field label="Role">
            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <Field label="Joined after">
            <input
              type="date"
              value={joined}
              onChange={(event) => {
                setJoined(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            />
          </Field>
        </div>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'name',
            header: 'Name',
            sortable: true,
            render: (user) => (
              <div>
                <p className="font-semibold text-naall-ink">{user.name}</p>
                <p className="text-xs text-slate-500">{user.phone || 'No phone'}</p>
              </div>
            ),
          },
          { key: 'email', header: 'Email', sortable: true },
          {
            key: 'role',
            header: 'Role',
            sortable: true,
            render: (user) => <Badge tone={user.role === 'admin' ? 'navy' : 'slate'}>{user.role}</Badge>,
          },
          {
            key: 'joinedAt',
            header: 'Joined',
            sortable: true,
            render: (user) => formatWhen(user.joinedAt),
          },
          {
            key: 'bookingCount',
            header: 'Bookings',
            render: (user) => <span className="font-medium">{user.bookingCount}</span>,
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
        empty="No users match."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onRowClick={(user) => setOpenId(user.id)}
        onExport={() =>
          downloadCsv(
            'naall-users.csv',
            rows.map((user) => ({
              name: user.name,
              email: user.email,
              role: user.role,
              phone: user.phone || '',
              joined: user.joinedAt,
              bookings: user.bookingCount,
            })),
          )
        }
      />
      {openId ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center">
          <Panel className="m-0 h-[min(32rem,90vh)] w-full max-w-lg overflow-y-auto rounded-none sm:m-4 sm:rounded-2xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-naall-navy">{detail.data?.user.name || 'User'}</h2>
                <p className="text-sm text-slate-500">{detail.data?.user.email}</p>
              </div>
              <button type="button" className={btnGhost} onClick={() => setOpenId('')}>
                Close
              </button>
            </div>
            {detail.isLoading ? (
              <p className="text-sm text-slate-500">Loading bookings…</p>
            ) : (detail.data?.bookings.length ?? 0) === 0 ? (
              <Empty>No bookings on file for this email.</Empty>
            ) : (
              <ul className="space-y-2 text-sm">
                {detail.data?.bookings.map((item) => (
                  <li key={item.id} className="flex flex-wrap justify-between gap-2 border-t border-slate-100 py-2">
                    <Link to={`/admin/bookings/${item.id}`} className="font-semibold text-naall-blue">
                      {item.reference} · {item.route}
                    </Link>
                    <span className="text-slate-500">
                      {formatMoney(item.amount)} · {item.status}
                    </span>
                    <span className="w-full text-xs text-slate-400">{formatDate(String(item.createdAt).slice(0, 10))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      ) : null}
    </div>
  )
}
