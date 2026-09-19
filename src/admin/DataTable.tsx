import type { ReactNode } from 'react'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { cn } from '../lib/cn'
import { Empty, Panel, btnGhost } from './ui'

export type Column<T> = {
  key: string
  header: string
  sortable?: boolean
  className?: string
  render?: (row: T) => ReactNode
}

type DataTableProps<T> = {
  columns: Column<T>[]
  rows: T[]
  total: number
  page: number
  pageSize: number
  sort?: string
  dir?: 'asc' | 'desc'
  loading?: boolean
  error?: string
  empty?: string
  onPage: (page: number) => void
  onSort?: (key: string) => void
  onExport?: () => void
  onRowClick?: (row: T) => void
  rowKey?: (row: T) => string
}

export function DataTable<T extends object>({
  columns,
  rows,
  total,
  page,
  pageSize,
  sort,
  dir = 'desc',
  loading,
  error,
  empty = 'No records match.',
  onPage,
  onSort,
  onExport,
  onRowClick,
  rowKey,
}: DataTableProps<T>) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)

  return (
    <Panel className="overflow-hidden p-0 sm:p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <p className="text-xs text-slate-500">
          {loading ? 'Loading…' : `${from}–${to} of ${total}`}
        </p>
        {onExport ? (
          <button type="button" className={btnGhost} onClick={onExport} disabled={rows.length === 0}>
            <Download className="mr-1 size-4" />
            Export CSV
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="px-4 py-8 text-center text-sm text-red-600">{error}</p>
      ) : loading && rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-slate-500">Loading records…</p>
      ) : rows.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[44rem] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className={cn('px-4 py-3', column.className)}>
                    {column.sortable && onSort ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 font-semibold"
                        onClick={() => onSort(column.key)}
                      >
                        {column.header}
                        {sort === column.key ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const key = rowKey?.(row) || String((row as { id?: string }).id ?? index)
                return (
                  <tr
                    key={key}
                    className={cn('border-t border-slate-100', onRowClick && 'cursor-pointer hover:bg-slate-50')}
                    onClick={() => onRowClick?.(row)}
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={cn('px-4 py-3 align-top', column.className)}>
                        {column.render
                          ? column.render(row)
                          : String((row as Record<string, unknown>)[column.key] ?? '—')}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
        <button
          type="button"
          className={btnGhost}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft className="size-4" />
          Prev
        </button>
        <p className="text-xs text-slate-500">
          Page {page} of {pages}
        </p>
        <button
          type="button"
          className={btnGhost}
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </button>
      </div>
    </Panel>
  )
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <Panel className="mb-4">{children}</Panel>
}

export function useTableState(defaults?: { sort?: string; pageSize?: number }) {
  const [q, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState(defaults?.sort || 'createdAt')
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  const pageSize = defaults?.pageSize || 10

  function setQ(value: string) {
    setQuery(value)
    setPage(1)
  }

  function toggleSort(key: string) {
    if (sort === key) setDir((current) => (current === 'asc' ? 'desc' : 'asc'))
    else {
      setSort(key)
      setDir('desc')
    }
    setPage(1)
  }

  return { q, setQ, page, setPage, sort, dir, toggleSort, pageSize }
}
