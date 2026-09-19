import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, qs } from '../../lib/api'
import { downloadCsv } from '../../lib/csv'
import { formatMoney, formatWhen } from '../../lib/format'
import { DataTable, FilterBar, useTableState } from '../DataTable'
import { useFlash } from '../flash'
import type { DeskLead, LeadStage } from '../types'
import { Field, PageHeader, inputClass } from '../ui'

const stages: LeadStage[] = ['started', 'payment', 'hotel-enquiry', 'hotel-payment', 'paid', 'unpaid', 'failed']

type Response = { rows: DeskLead[]; total: number }

export function UnpaidLeadsPage() {
  const table = useTableState()
  const [stage, setStage] = useState('')
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)

  const query = useQuery({
    queryKey: ['admin', 'leads', table.q, table.page, table.sort, table.dir, stage],
    queryFn: () =>
      api<Response>(
        `/api/admin/leads${qs({
          q: table.q,
          page: table.page,
          pageSize: table.pageSize,
          sort: table.sort,
          dir: table.dir,
          stage,
        })}`,
      ),
  })

  const update = useMutation({
    mutationFn: ({ id, next }: { id: string; next: string }) =>
      api(`/api/admin/leads/${id}`, { method: 'PATCH', body: JSON.stringify({ stage: next }) }),
    onSuccess: () => {
      setFlash('Lead updated.')
      void queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })

  const rows = query.data?.rows ?? []

  return (
    <div>
      <PageHeader
        title="Unpaid & leads"
        hint="Abandoned checkouts and started payments. Update stage after you call the traveller."
      />
      <FilterBar>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Search">
            <input
              value={table.q}
              onChange={(event) => table.setQ(event.target.value)}
              placeholder="Name, email, phone, route"
              className={inputClass}
            />
          </Field>
          <Field label="Stage">
            <select
              value={stage}
              onChange={(event) => {
                setStage(event.target.value)
                table.setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All</option>
              {stages.map((item) => (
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
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-slate-500">
                  {item.email} · {item.phone || 'no phone'}
                </p>
              </div>
            ),
          },
          {
            key: 'stage',
            header: 'Stage',
            sortable: true,
            render: (item) => (
              <select
                value={item.stage}
                className={inputClass}
                onChange={(event) => update.mutate({ id: item.id, next: event.target.value })}
                onClick={(event) => event.stopPropagation()}
              >
                {stages.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ),
          },
          { key: 'detail', header: 'Detail' },
          {
            key: 'amount',
            header: 'Amount',
            sortable: true,
            render: (item) => (
              <div>
                <p>{item.amount ? formatMoney(item.amount) : '—'}</p>
                <p className="text-xs text-slate-400">{formatWhen(item.createdAt)}</p>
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
        empty="No leads match."
        onPage={table.setPage}
        onSort={table.toggleSort}
        onExport={() =>
          downloadCsv(
            'naall-leads.csv',
            rows.map((item) => ({
              name: item.name,
              email: item.email,
              phone: item.phone,
              stage: item.stage,
              detail: item.detail,
              amount: item.amount,
            })),
          )
        }
      />
    </div>
  )
}
