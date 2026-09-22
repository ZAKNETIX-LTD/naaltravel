import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import { cn } from '../lib/cn'
import { useSessionStore } from '../store/sessionStore'

const fieldClass =
  'mt-1.5 min-h-12 w-full rounded-lg border border-[#e6dcc8] bg-[#fbf8f1] px-3.5 text-[#1c1915] outline-none transition placeholder:text-[#b3a894] focus:border-naall-gold focus:bg-white focus:ring-2 focus:ring-naall-gold/25'

export function LoginPage() {
  const navigate = useNavigate()
  const login = useSessionStore((state) => state.login)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (mode === 'register') {
      if (!firstName.trim() || !lastName.trim()) {
        setError('First name and last name are required.')
        return
      }
      if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
        setError('Enter a valid phone number.')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      if (!agreed) {
        setError('Accept the terms and privacy notice to continue.')
        return
      }
    }

    setPending(true)
    try {
      const path = mode === 'register' ? '/api/auth/register' : '/api/auth/login'
      const body =
        mode === 'register'
          ? {
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              email: email.trim().toLowerCase(),
              phone: phone.trim(),
              password,
              confirmPassword,
            }
          : { email: email.trim().toLowerCase(), password }
      const data = await api<{ token: string; user: { name: string; email: string; role: 'user' | 'admin' } }>(path, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      login(data)
      navigate(data.user.role === 'admin' ? '/admin' : '/bookings')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="bg-[#f3eee4] px-4 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-[26rem]">
        <article className="relative overflow-hidden rounded-2xl bg-[#fffdf8] shadow-[0_18px_50px_-32px_rgba(60,40,10,0.45)]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-4"
            style={{
              backgroundImage: 'radial-gradient(circle at 0 10px, #f3eee4 7px, transparent 8px)',
              backgroundSize: '16px 22px',
            }}
          />
          <div className="border-l border-dashed border-[#e0d4bc] py-9 pr-7 pl-9 sm:py-10 sm:pr-9 sm:pl-11">
            <div className="flex items-center justify-between gap-4 text-[11px] font-semibold tracking-[0.18em] text-[#9a8454] uppercase">
              <span>Passenger</span>
              <span>NAALL</span>
            </div>
            <h1 className="font-display mt-4 text-[2.1rem] leading-none text-[#1c1915]">
              {mode === 'register' ? 'Join the desk' : 'Welcome back'}
            </h1>
            <p className="mt-3 flex items-center gap-2 text-xs tracking-[0.14em] text-[#9a8454] uppercase">
              LOS
              <span className="h-px flex-1 border-t border-dashed border-[#d9ccb0]" />
              DXB
            </p>
            <p className="mt-4 text-sm leading-6 text-[#6f675c]">
              {mode === 'register'
                ? 'Create an account with the details the desk will use on your bookings.'
                : 'Sign in with the email on your booking.'}
            </p>

            <form onSubmit={onSubmit} className="mt-7 space-y-4">
              {mode === 'register' ? (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium text-[#5c554b]">
                    First name
                    <input
                      required
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block text-sm font-medium text-[#5c554b]">
                    Last name
                    <input
                      required
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      className={fieldClass}
                    />
                  </label>
                </div>
              ) : null}
              <label className="block text-sm font-medium text-[#5c554b]">
                Email
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className={fieldClass}
                />
              </label>
              {mode === 'register' ? (
                <label className="block text-sm font-medium text-[#5c554b]">
                  Phone
                  <input
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="+234 801 234 5678"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className={fieldClass}
                  />
                </label>
              ) : null}
              <label className="block text-sm font-medium text-[#5c554b]">
                Password
                <div className="relative">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    minLength={mode === 'register' ? 8 : 6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={cn(fieldClass, 'pr-12')}
                  />
                  <button
                    type="button"
                    className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center text-[#9a8454] hover:text-[#1c1915]"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </label>
              {mode === 'register' ? (
                <label className="block text-sm font-medium text-[#5c554b]">
                  Confirm password
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={fieldClass}
                  />
                </label>
              ) : null}
              {mode === 'register' ? (
                <label className="flex cursor-pointer items-start gap-2 text-sm leading-5 text-[#5c554b]">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                    className="mt-1 accent-naall-navy"
                  />
                  <span>
                    I agree to NAALL{' '}
                    <Link to="/terms" className="font-semibold text-naall-navy underline">
                      terms
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="font-semibold text-naall-navy underline">
                      privacy notice
                    </Link>
                    .
                  </span>
                </label>
              ) : null}
              {error ? (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={pending}
                className="mt-1 min-h-12 w-full rounded-lg bg-naall-gold text-sm font-semibold text-[#1c1915] hover:bg-naall-gold-light disabled:opacity-60"
              >
                {pending ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}
              </button>
            </form>
          </div>
        </article>

        <p className="mt-6 text-center text-sm text-[#6f675c]">
          {mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                className="font-semibold text-[#1c1915] underline decoration-naall-gold underline-offset-4"
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New here?{' '}
              <button
                type="button"
                className="font-semibold text-[#1c1915] underline decoration-naall-gold underline-offset-4"
                onClick={() => {
                  setMode('register')
                  setError('')
                }}
              >
                Create an account
              </button>
            </>
          )}
        </p>
        <p className="mt-2 text-center text-sm text-[#6f675c]">
          <Link to="/" className="underline decoration-[#d9ccb0] underline-offset-4 hover:text-[#1c1915]">
            Search flights
          </Link>
          <span className="mx-2 text-[#cbbd9f]">·</span>
          <Link to="/bookings" className="underline decoration-[#d9ccb0] underline-offset-4 hover:text-[#1c1915]">
            Find a booking
          </Link>
        </p>
      </div>
    </div>
  )
}
