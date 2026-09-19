import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatWhen } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import { useFlash } from '../flash'
import type { DeskEnquiry, EnquiryStatus } from '../types'
import { Badge, Field, PageHeader, inputClass } from '../ui'

const statuses: EnquiryStatus[] = ['pending', 'contacted', 'closed']

type Response = { rows: DeskEnquiry[]; total: number }

export function EnquiriesPage() {
  const table = useTableState()
  const [status, setStatus] = useState('')
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)

  const query = useQuery({
    queryKey: ['admin', 'enquiries', table.q, table.page, table.sort, table.dir, status],
    queryFn: () =>
      api<Response>(
        `/api/admin/enquiries${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          status,
        })}`,
      ),
  })

  const update = useMutation({
    mutationFn: ({ id, next }: { id: string; next: EnquiryStatus }) =>
      api(`/api/admin/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) }),
    onSuccess: () => {
      setFlash('Enquiry updated.')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] })
    },
  })

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader title="Umrah enquiries" hint="Inbox from the public contact form. Mark contacted or closed after follow-up." />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Search">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Name, email, package, message"
              className={inputClass}
            />
          </Field>
          <Field label="Status">
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </FilterBar>
      <DataTable
        columns={[
          {
            key: 'name',
            header: 'Person',
            sortable: true,
            render: (item) => (
              <div>
                <p className="font-semibold">{item.name}</p>
                <p className="text-xs text-slate-500">
                  {item.email} · {item.phone || 'no phone'}
                </p>
              </div>
            ),
          },
          {
            key: 'packageName',
            header: 'Package',
            render: (item) => (
              <div>
                <p>{item.packageName || 'No package selected'}</p>
                <p className="text-xs text-slate-500">
                  {item.travellers} traveller{item.travellers === 1 ? '' : 's'}
                  {item.visaUploaded ? ' · visa uploaded' : ''}
                </p>
              </div>
            ),
          },
          {
            key: 'message',
            header: 'Message',
            render: (item) => <p className="max-w-sm text-slate-700">{item.message}</p>,
          },
          {
            key: 'status',
            header: 'Status',
            render: (item) => (
              <select
                value={item.status}
                className={inputClass}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) => update.mutate({ id: item.id, next: event.target.value as EnquiryStatus })}
              >
                {statuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ),
          },
          {
            key: 'createdAt',
            header: 'When',
            sortable: true,
            render: (item) => (
              <div>
                <Badge tone={item.status === 'closed' ? 'green' : item.status === 'contacted' ? 'navy' : 'gold'}>
                  {item.status}
                </Badge>
                <p className="mt-1 text-xs text-slate-400">{formatWhen(item.createdAt)}</p>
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
        empty="No Umrah interest forms yet."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-enquiries.csv',
            rows.map((item) => ({
              name: item.name,
              email: item.email,
              phone: item.phone,
              package: item.packageName,
              status: item.status,
              message: item.message,
            })),
          )
        }
      />
    </div>
  )
}
