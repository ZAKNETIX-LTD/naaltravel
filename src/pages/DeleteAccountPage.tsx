import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { brand } from '../lib/brand'

export function DeleteAccountPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [mode, setMode] = useState<'delete' | 'request'>('delete')

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
      .trim()
      .toLowerCase()
    const password = String(form.get('password') ?? '')
    const reason = String(form.get('reason') ?? '').trim()
    const confirm = form.get('confirm') === 'on'

    if (!confirm) {
      setError('Confirm that you want to delete this account.')
      setPending(false)
      return
    }

    try {
      await api('/api/auth/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password: mode === 'delete' ? password : undefined,
          reason,
          requestOnly: mode === 'request',
        }),
      })
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process deletion.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Delete your account</h1>
      <p className="mt-3 text-sm leading-7 text-slate-600">
        Use this page to remove your {brand.shortName} app / website account. Signed-in users should delete
        from the iOS app under Account → Delete account (Apple App Store Guideline 5.1.1). This page is the
        public web option if you cannot open the app.
      </p>

      <div className="mt-6 space-y-3 rounded-2xl bg-white p-5 text-sm leading-7 text-slate-600 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-bold text-naall-navy">What is deleted</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your login profile (name, email, phone, password hash)</li>
          <li>App session access — you will need to register again to sign in</li>
        </ul>
        <h2 className="pt-2 font-bold text-naall-navy">What may be kept</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Booking, ticketing and payment records required for airline rules, tax or disputes (retained and
            restricted; not used for marketing)
          </li>
          <li>Anonymised analytics</li>
        </ul>
        <p>
          Profile deletion is completed within <strong>30 days</strong> (usually immediately when you confirm
          with your password). Read the{' '}
          <Link to="/privacy" className="font-semibold text-naall-navy underline">
            privacy policy
          </Link>
          .
        </p>
      </div>

      {sent ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-naall-navy shadow-sm ring-1 ring-slate-200">
          {mode === 'delete'
            ? 'Your account has been deleted. You can close this page.'
            : 'Deletion request received. The desk will process it within 30 days and email you when done.'}
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex gap-2 rounded-xl bg-slate-50 p-1 text-sm font-semibold">
            <button
              type="button"
              className={`flex-1 rounded-lg px-3 py-2 ${mode === 'delete' ? 'bg-naall-navy text-white' : 'text-slate-600'}`}
              onClick={() => setMode('delete')}
            >
              Delete now
            </button>
            <button
              type="button"
              className={`flex-1 rounded-lg px-3 py-2 ${mode === 'request' ? 'bg-naall-navy text-white' : 'text-slate-600'}`}
              onClick={() => setMode('request')}
            >
              Request by email
            </button>
          </div>

          <input
            required
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Account email"
            className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
          />
          {mode === 'delete' ? (
            <input
              required
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
            />
          ) : (
            <p className="text-xs text-slate-500">
              We will verify ownership of this email before removing the account. Prefer “Delete now” if you
              still know your password.
            </p>
          )}
          <textarea
            name="reason"
            rows={3}
            placeholder="Optional reason"
            className="w-full rounded-xl border border-slate-200 px-3 py-3"
          />
          <label className="flex items-start gap-3 text-sm text-slate-600">
            <input required name="confirm" type="checkbox" className="mt-1" />
            <span>
              I understand this permanently deletes my {brand.shortName} account login and cannot be undone.
            </span>
          </label>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 w-full rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {pending ? 'Working…' : mode === 'delete' ? 'Delete my account' : 'Submit deletion request'}
          </button>
        </form>
      )}
    </div>
  )
}
