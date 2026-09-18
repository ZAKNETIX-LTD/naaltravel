import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSessionStore } from '../store/sessionStore'

export function LoginPage() {
  const navigate = useNavigate()
  const login = useSessionStore((state) => state.login)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    login({ name, email })
    navigate('/bookings')
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-naall-gold">NAALL account</p>
      <h1 className="mt-2 text-3xl font-bold text-naall-navy">Login</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        This demo keeps your session on this device only. A live agency login will sit here later.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6">
        <label className="block text-sm font-medium text-slate-600">
          Full name
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
          />
        </label>
        <label className="block text-sm font-medium text-slate-600">
          Email
          <input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 px-3 py-3"
          />
        </label>
        <button type="submit" className="w-full rounded-xl bg-naall-navy py-2.5 text-sm font-bold text-white">
          Continue
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Prefer to book as a guest?{' '}
        <Link to="/" className="font-semibold text-naall-blue">
          Search flights
        </Link>
      </p>
    </div>
  )
}
