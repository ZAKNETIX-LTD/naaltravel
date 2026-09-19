import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useFlash } from '../flash'
import type { CommissionSettings } from '../types'
import { Field, PageHeader, Panel, btnPrimary, inputClass } from '../ui'

export function CommissionPage() {
  const queryClient = useQueryClient()
  const setFlash = useFlash((state) => state.setFlash)
  const query = useQuery({
    queryKey: ['admin', 'commission'],
    queryFn: () => api<{ commission: CommissionSettings }>('/api/admin/commission'),
  })
  const [draft, setDraft] = useState<CommissionSettings>({ enabled: false, flightsPercent: 0 })

  useEffect(() => {
    if (query.data?.commission) setDraft(query.data.commission)
  }, [query.data])

  const save = useMutation({
    mutationFn: (commission: CommissionSettings) =>
      api('/api/admin/commission', { method: 'PUT', body: JSON.stringify(commission) }),
    onSuccess: () => {
      setFlash('Commission saved.')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'commission'] })
    },
  })

  return (
    <div>
      <PageHeader
        title="Commission & pricing"
        hint="Markup on supplier quotes. Umrah package prices are edited on Umrah Packages, not here."
      />
      <Panel className="max-w-xl">
        {query.isError ? <p className="mb-3 text-sm text-red-600">{(query.error as Error).message}</p> : null}
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
          Apply markup on quotes
        </label>
        <div className="mt-4 max-w-xs">
          <Field label="Flights %">
            <input
              type="number"
              min={0}
              step={0.1}
              value={draft.flightsPercent}
              onChange={(event) => setDraft({ ...draft, flightsPercent: Number(event.target.value) })}
              className={inputClass}
            />
          </Field>
        </div>
        <button type="button" className={`${btnPrimary} mt-4`} onClick={() => save.mutate(draft)}>
          Save
        </button>
      </Panel>
    </div>
  )
}
