import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { brand } from '../lib/brand'
import { deskPackageToPublic } from '../admin/packages'
import type { DeskUmrahPackage } from '../admin/types'

export function ContactPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [params] = useSearchParams()
  const packagesQuery = useQuery({
    queryKey: ['public', 'packages'],
    queryFn: () => api<{ packages: DeskUmrahPackage[] }>('/api/packages'),
  })
  const packages = packagesQuery.data?.packages ?? []
  const pack = packages.find((item) => item.id === params.get('package'))
  const defaultMessage = pack
    ? `I would like to request the ${pack.title} Umrah package (${pack.nights} nights).`
    : ''

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    const form = new FormData(event.currentTarget)
    try {
      await api('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          name: String(form.get('name') ?? ''),
          email: String(form.get('email') ?? ''),
          phone: String(form.get('phone') ?? ''),
          travellers: Number(form.get('travellers') ?? 1) || 1,
          packageId: pack?.id ?? '',
          packageName: pack?.title ?? '',
          message: String(form.get('message') ?? ''),
          visaUploaded: false,
        }),
      })
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Contact us</h1>
      <p className="mt-3 text-slate-600">
        Write the {brand.shortName} desk. Umrah requests land in the Admin enquiry inbox.
      </p>
      {pack ? (
        <p className="mt-3 text-sm font-medium text-naall-navy">
          Requesting {deskPackageToPublic(pack).name}
        </p>
      ) : null}
      {sent ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-naall-navy shadow-sm ring-1 ring-slate-200">
          Received. We will reply from the agency desk.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <input required name="name" placeholder="Name" className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3" />
          <input required name="email" type="email" placeholder="Email" className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3" />
          <input name="phone" placeholder="Phone / WhatsApp" className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3" />
          {pack ? (
            <input
              name="travellers"
              type="number"
              min={1}
              defaultValue={1}
              placeholder="Travellers"
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
            />
          ) : null}
          <textarea
            required
            name="message"
            rows={5}
            defaultValue={defaultMessage}
            placeholder="How can we help?"
            className="w-full rounded-xl border border-slate-200 px-3 py-3"
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 w-full rounded-xl bg-naall-navy px-5 py-3 text-sm font-bold text-white sm:w-auto disabled:opacity-60"
          >
            {pending ? 'Sending…' : 'Send'}
          </button>
        </form>
      )}
    </div>
  )
}
