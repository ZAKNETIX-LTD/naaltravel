import { useEffect, useMemo, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { bookingReference, formatMoney } from '../lib/format'
import { holdDeposit, offersTotal } from '../lib/pricing'
import { priceFlightOffers } from '../lib/flightApi'
import { brand } from '../lib/brand'
import { useBookingStore } from '../store/bookingStore'
import type { FlightOffer, PassengerDetails, PassengerType } from '../types/flight'

const passengerSchema = z.object({
  type: z.enum(['adult', 'child', 'infant']),
  firstName: z.string().min(2, 'Enter a first name'),
  lastName: z.string().min(2, 'Enter a last name'),
  gender: z.enum(['female', 'male']),
  dateOfBirth: z.string().min(1, 'Enter date of birth'),
})

const checkoutSchema = z.object({
  contactEmail: z.string().email('Enter a valid email'),
  contactPhone: z.string().min(8, 'Enter a phone number'),
  passengers: z.array(passengerSchema).min(1),
})

type CheckoutValues = z.infer<typeof checkoutSchema>

function slotsFromSearch(adults: number, children: number, infants: number): PassengerDetails[] {
  const empty = (type: PassengerType): PassengerDetails => ({
    type,
    firstName: '',
    lastName: '',
    gender: 'female',
    dateOfBirth: '',
  })
  return [
    ...Array.from({ length: adults }, () => empty('adult')),
    ...Array.from({ length: children }, () => empty('child')),
    ...Array.from({ length: infants }, () => empty('infant')),
  ]
}

const typeLabel: Record<PassengerType, string> = {
  adult: 'Adult',
  child: 'Child',
  infant: 'Infant',
}

function rawOffersForPricing(flights: FlightOffer[]) {
  const seen = new Set<string>()
  const raws: unknown[] = []
  for (const flight of flights) {
    if (!flight.raw || flight.price === 0) continue
    const key = String(flight.raw.id ?? flight.id)
    if (seen.has(key)) continue
    seen.add(key)
    raws.push(flight.raw)
  }
  return raws
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const outbound = useBookingStore((state) => state.outbound)
  const inbound = useBookingStore((state) => state.inbound)
  const selectedLegs = useBookingStore((state) => state.selectedLegs)
  const addBooking = useBookingStore((state) => state.addBooking)
  const [holdAndFly, setHoldAndFly] = useState(false)
  const [pricedTotal, setPricedTotal] = useState<number | null>(null)
  const [pricedCurrency, setPricedCurrency] = useState<string | undefined>()
  const [priceNote, setPriceNote] = useState('')
  const [pricing, setPricing] = useState(false)
  const [priceError, setPriceError] = useState('')

  const defaults = useMemo(
    () => ({
      contactEmail: '',
      contactPhone: '',
      passengers: slotsFromSearch(
        search.passengers.adults,
        search.passengers.children,
        search.passengers.infants,
      ),
    }),
    [search.passengers],
  )

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: defaults,
  })
  const { fields } = useFieldArray({ control: form.control, name: 'passengers' })

  const isMulti = search.tripType === 'multicity'
  const flights = useMemo(
    () =>
      isMulti ? selectedLegs : [outbound, inbound].filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [isMulti, selectedLegs, outbound, inbound],
  )

  useEffect(() => {
    const raws = rawOffersForPricing(flights)
    if (raws.length === 0) return
    let cancelled = false
    setPricing(true)
    setPriceError('')
    const listed = offersTotal(search, flights)
    priceFlightOffers(raws)
      .then((result) => {
        if (cancelled) return
        setPricedTotal(result.total ?? null)
        setPricedCurrency(result.currency)
        if (result.total != null && listed > 0 && Math.abs(result.total - listed) >= 1) {
          setPriceNote('The live fare changed on revalidation. The amount below is the current price.')
        } else {
          setPriceNote('')
        }
      })
      .catch((error: Error) => {
        if (cancelled) return
        setPriceError(error.message || 'Could not revalidate this fare.')
      })
      .finally(() => {
        if (!cancelled) setPricing(false)
      })
    return () => {
      cancelled = true
    }
  }, [flights, search.passengers, search.tripType])

  if (isMulti) {
    if (selectedLegs.length !== (search.legs?.length ?? 0) || !selectedLegs[0]) {
      return <Navigate to="/flights" replace />
    }
  } else if (!outbound || !search.from || !search.to) {
    return <Navigate to="/" replace />
  }
  if (!isMulti && search.tripType === 'roundtrip' && !inbound) {
    return <Navigate to="/flights" replace />
  }

  const selectedOutbound = isMulti ? selectedLegs[0] : outbound
  const selectedInbound = isMulti ? selectedLegs[1] ?? null : inbound
  if (!selectedOutbound) {
    return <Navigate to="/flights" replace />
  }
  const origin = search.from
  const destination = search.to
  if (!origin || !destination) {
    return <Navigate to="/" replace />
  }
  const bookedOutbound = selectedOutbound
  const bookedInbound = selectedInbound
  const listedTotal = offersTotal(search, isMulti ? selectedLegs : [outbound, inbound])
  const total = pricedTotal ?? listedTotal
  const fareCurrency = pricedCurrency ?? bookedOutbound.currency
  const canHold = flights.every((flight) => flight.refundable)
  const deposit = holdDeposit(total, brand.holdDepositPercent)

  function onSubmit(values: CheckoutValues) {
    const reference = bookingReference()
    addBooking({
      reference,
      createdAt: new Date().toISOString(),
      search,
      outbound: bookedOutbound,
      inbound: bookedInbound,
      extraLegs: isMulti ? selectedLegs.slice(1) : undefined,
      holdAndFly: canHold && holdAndFly,
      contactEmail: values.contactEmail,
      contactPhone: values.contactPhone,
      passengers: values.passengers,
      total,
      currency: fareCurrency,
    })
    navigate(`/confirmation/${reference}`)
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <h1 className="text-2xl font-bold text-naall-navy">Passenger details</h1>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-bold text-naall-ink">Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-600">
              Email
              <input
                type="email"
                className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink"
                {...form.register('contactEmail')}
              />
              {form.formState.errors.contactEmail ? (
                <span className="text-xs text-red-600">{form.formState.errors.contactEmail.message}</span>
              ) : null}
            </label>
            <label className="block text-sm font-medium text-slate-600">
              Phone
              <input
                type="tel"
                className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink"
                {...form.register('contactPhone')}
              />
              {form.formState.errors.contactPhone ? (
                <span className="text-xs text-red-600">{form.formState.errors.contactPhone.message}</span>
              ) : null}
            </label>
          </div>
        </section>

        {fields.map((field, index) => (
          <section key={field.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-4 font-bold text-naall-ink">
              {typeLabel[field.type]} {index + 1}
            </h2>
            <input type="hidden" {...form.register(`passengers.${index}.type`)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-600">
                First name
                <input
                  className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink"
                  {...form.register(`passengers.${index}.firstName`)}
                />
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Last name
                <input
                  className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink"
                  {...form.register(`passengers.${index}.lastName`)}
                />
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Gender
                <select
                  className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink"
                  {...form.register(`passengers.${index}.gender`)}
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Date of birth
                <input
                  type="date"
                  className="mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink"
                  {...form.register(`passengers.${index}.dateOfBirth`)}
                />
              </label>
            </div>
          </section>
        ))}

        {canHold ? (
          <label className="flex items-start gap-3 rounded-2xl border border-naall-gold/40 bg-amber-50 p-4 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-naall-navy"
              checked={holdAndFly}
              onChange={(event) => setHoldAndFly(event.target.checked)}
            />
            <span>
              <span className="font-bold text-naall-navy">{brand.holdAndFly}</span>
              {' — '}pay {formatMoney(deposit, fareCurrency)} now ({brand.holdDepositPercent}%) and the rest at
              least {brand.holdBalanceDays} days before departure.
            </span>
          </label>
        ) : (
          <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {brand.holdAndFly} is only available when every selected fare is refundable.
          </p>
        )}

        <button
          type="submit"
          disabled={pricing}
          className="w-full rounded-xl bg-naall-gold px-6 py-3 text-sm font-bold text-naall-deep hover:bg-naall-gold-light disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {pricing ? 'Revalidating fare…' : 'Confirm booking'}
        </button>
      </form>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
        <h2 className="mb-3 font-bold text-naall-navy">
          {holdAndFly && canHold ? brand.holdAndFly : 'Trip total'}
        </h2>
        <p className="text-sm text-slate-600">
          {origin.city} → {destination.city}
        </p>
        <p className="mt-2 text-sm text-slate-600">{selectedOutbound.airline.name} outbound</p>
        {selectedInbound ? (
          <p className="text-sm text-slate-600">{selectedInbound.airline.name} return</p>
        ) : null}
        {isMulti && selectedLegs.length > 2
          ? selectedLegs.slice(2).map((leg) => (
              <p key={leg.id} className="text-sm text-slate-600">
                {leg.airline.name} extra leg
              </p>
            ))
          : null}
        <p className="mt-4 text-2xl font-bold text-naall-navy">{formatMoney(total, fareCurrency)}</p>
        {holdAndFly && canHold ? (
          <p className="mt-1 text-sm font-semibold text-naall-navy">
            Due now {formatMoney(deposit, fareCurrency)}
          </p>
        ) : null}
        {pricing ? <p className="mt-2 text-xs text-slate-500">Revalidating the live Amadeus fare…</p> : null}
        {priceNote ? <p className="mt-2 text-xs font-medium text-amber-800">{priceNote}</p> : null}
        {priceError ? <p className="mt-2 text-xs text-red-600">{priceError}</p> : null}
        <p className="mt-2 text-xs text-slate-500">
          Live Amadeus fare. Ticketing is not enabled on this account — the reservation is saved on this device only.
        </p>
      </aside>
    </div>
  )
}
