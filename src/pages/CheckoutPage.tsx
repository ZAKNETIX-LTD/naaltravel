import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { bookingReference, cabinLabel, formatDate, formatDuration, formatMoney, formatTime, passengerSummary } from '../lib/format'
import { holdDeposit, offersTotal } from '../lib/pricing'
import { applyPricedOffer } from '../lib/amadeusTransform'
import { priceFlightOffers } from '../lib/flightApi'
import { api } from '../lib/api'
import { brand } from '../lib/brand'
import { LOCAL_ID_TYPES, requiresPassportForTrip } from '../lib/domesticTrip'
import { formatOfferCountdown, getOfferRemainingMs, isOfferExpired, OFFER_EXPIRED_MESSAGE, readOfferLock, stampOfferLock } from '../lib/offerLock'
import { validateDobForTravel } from '../lib/passengerAge'
import { useBookingStore } from '../store/bookingStore'
import type { FlightOffer, FlightSegment, PassengerDetails, PassengerType } from '../types/flight'

const passengerSchema = z.object({
  type: z.enum(['adult', 'child', 'infant']),
  firstName: z.string().min(2, 'Enter a first name'),
  lastName: z.string().min(2, 'Enter a last name'),
  middleName: z.string().optional(),
  gender: z.enum(['female', 'male', 'other']),
  dateOfBirth: z.string().min(1, 'Enter date of birth'),
  nationality: z.string().min(2, 'Select nationality'),
  passportNumber: z.string().optional(),
  passportExpiry: z.string().optional(),
  idDocumentType: z.string().optional(),
  idDocumentNumber: z.string().optional(),
  idDocumentExpiry: z.string().optional(),
})

const checkoutSchema = z.object({
  contactEmail: z.string().email('Enter a valid email'),
  contactPhone: z.string().min(8, 'Enter a phone number'),
  agreed: z.boolean().refine((value) => value === true, { message: 'Accept the terms to continue' }),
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
    nationality: 'NG',
    idDocumentType: 'nin',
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

function Timeline({ segments }: { segments: FlightSegment[] }) {
  return (
    <ol className="space-y-4">
      {segments.map((segment, index) => (
        <li key={`${segment.flightNumber}-${index}`} className="flex gap-3">
          <div className="flex w-4 flex-col items-center">
            <span className="mt-1 size-2.5 rounded-full bg-naall-navy" />
            {index < segments.length - 1 ? <span className="w-px flex-1 bg-slate-200" /> : null}
          </div>
          <div className="min-w-0 flex-1 pb-2">
            <p className="text-sm font-semibold text-naall-ink">
              {formatTime(segment.departAt)} {segment.from.code}
              <span className="mx-2 text-slate-400">→</span>
              {formatTime(segment.arriveAt)} {segment.to.code}
            </p>
            <p className="text-xs text-slate-500">
              {segment.airlineName || segment.airlineCode} · {segment.flightNumber}
              {segment.aircraft ? ` · ${segment.aircraft}` : ''} · {formatDuration(segment.durationMinutes)}
            </p>
            <p className="text-xs text-slate-500">
              {segment.from.city} → {segment.to.city}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const outbound = useBookingStore((state) => state.outbound)
  const inbound = useBookingStore((state) => state.inbound)
  const selectedLegs = useBookingStore((state) => state.selectedLegs)
  const addBooking = useBookingStore((state) => state.addBooking)
  const selectOutbound = useBookingStore((state) => state.selectOutbound)
  const setPricedOffer = useBookingStore((state) => state.setPricedOffer)
  const [holdAndFly, setHoldAndFly] = useState(false)
  const [pricedTotal, setPricedTotal] = useState<number | null>(null)
  const [pricedCurrency, setPricedCurrency] = useState<string | undefined>()
  const [priceNote, setPriceNote] = useState('')
  const [pricing, setPricing] = useState(false)
  const [priceError, setPriceError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [remaining, setRemaining] = useState(() => getOfferRemainingMs(readOfferLock()))
  const leadSent = useRef(false)

  const defaults = useMemo(
    () => ({
      contactEmail: '',
      contactPhone: '',
      agreed: false,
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
    const tick = () => {
      const lock = readOfferLock()
      setRemaining(getOfferRemainingMs(lock))
      if (isOfferExpired(lock)) {
        window.alert(OFFER_EXPIRED_MESSAGE)
        navigate('/', { replace: true })
      }
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [navigate])

  const priceKey = flights.map((item) => item.amadeusOfferId || item.id).join('|')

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
        if (!result.valid) {
          setPriceError(result.error || 'This fare is no longer available. Pick another flight.')
          setPricedTotal(null)
          return
        }
        setPricedTotal(result.total ?? null)
        setPricedCurrency(result.currency)
        setPricedOffer(result.pricedOffer || null)
        const current = useBookingStore.getState().outbound
        if (result.pricedOffer && current) {
          selectOutbound(applyPricedOffer(current, result.pricedOffer, result.included))
        }
        stampOfferLock()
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
  }, [priceKey, search.passengers, search.tripType, selectOutbound, setPricedOffer])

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
  const origin = search.from || selectedOutbound.segments[0]?.from
  const destination = search.to || selectedOutbound.segments[selectedOutbound.segments.length - 1]?.to
  if (!origin || !destination) {
    return <Navigate to="/" replace />
  }
  const originCity = origin.city
  const originCode = origin.code
  const destinationCity = destination.city
  const destinationCode = destination.code
  const bookedOutbound = selectedOutbound
  const bookedInbound = selectedInbound
  const listedTotal = offersTotal(search, isMulti ? selectedLegs : [outbound, inbound])
  const total = pricedTotal ?? listedTotal
  const fareCurrency = pricedCurrency ?? bookedOutbound.currency
  const canHold = flights.every((flight) => flight.refundable)
  const deposit = holdDeposit(total, brand.holdDepositPercent)
  const needsPassport = requiresPassportForTrip(bookedOutbound, bookedInbound, isMulti ? selectedLegs : [])
  const fareRules = bookedOutbound.fareRules

  async function captureLead(email: string, name?: string) {
    if (!email.includes('@') || leadSent.current) return
    leadSent.current = true
    void api('/api/leads', {
      method: 'POST',
      body: JSON.stringify({
        stage: 'booking',
        email,
        name: name || 'Guest',
        phone: form.getValues('contactPhone'),
        detail: `${originCode} → ${destinationCode} · ${bookedOutbound.flightNumber || bookedOutbound.airline.name}`,
        amount: total,
        origin: originCode,
        destination: destinationCode,
        totalPrice: total,
        currency: fareCurrency,
      }),
    }).catch(() => undefined)
  }

  async function onSubmit(values: CheckoutValues) {
    const depart = search.departDate || bookedOutbound.segments[0]?.departAt?.slice(0, 10) || ''
    for (const [index, person] of values.passengers.entries()) {
      const dobErr = validateDobForTravel(person.dateOfBirth, depart, person.type)
      if (dobErr) {
        setSaveError(`Traveller ${index + 1}: ${dobErr}`)
        return
      }
      if (needsPassport) {
        if (!person.passportNumber || !person.passportExpiry) {
          setSaveError(`Passport number and expiry are required for traveller ${index + 1}.`)
          return
        }
      } else {
        const idNum = (person.idDocumentNumber || '').replace(/\s/g, '')
        if (!idNum) {
          setSaveError(`NIN or local ID is required for traveller ${index + 1}.`)
          return
        }
        if ((person.idDocumentType || 'nin') === 'nin' && !/^\d{11}$/.test(idNum)) {
          setSaveError(`Traveller ${index + 1}: NIN must be exactly 11 digits.`)
          return
        }
      }
    }
    if (priceError) {
      setSaveError('This fare could not be revalidated. Pick another flight.')
      return
    }
    const raws = rawOffersForPricing(flights)
    setSaving(true)
    setSaveError('')
    if (raws.length) {
      const rev = await priceFlightOffers(raws)
      if (!rev.valid) {
        setSaving(false)
        setSaveError(rev.error || 'This flight is no longer available. Please search again.')
        return
      }
      setPricedTotal(rev.total ?? pricedTotal)
      setPricedOffer(rev.pricedOffer || null)
      stampOfferLock()
    }
    const reference = bookingReference()
    const first = values.passengers[0]
    const customerName = `${first.firstName} ${first.lastName}`.trim()
    const fare = pricedTotal ?? total
    try {
      await api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          reference,
          customerName,
          email: values.contactEmail,
          phone: values.contactPhone,
          route: `${originCity} → ${destinationCity}`,
          origin: originCode,
          destination: destinationCode,
          departDate: search.departDate,
          returnDate: search.returnDate || '',
          cabin: search.cabin,
          amount: canHold && holdAndFly ? deposit : fare,
          currency: fareCurrency,
          airline: bookedOutbound.airline.name,
          passengers: values.passengers.map((person) => ({
            firstName: person.firstName,
            lastName: person.lastName,
            type: person.type,
            dateOfBirth: person.dateOfBirth,
            nationality: person.nationality,
            passportNumber: person.passportNumber,
            idDocumentNumber: person.idDocumentNumber,
          })),
          notes: canHold && holdAndFly ? `${brand.holdAndFly} deposit` : '',
          status: 'confirmed',
          paymentStatus: 'unpaid',
          holdAndFly: canHold && holdAndFly,
          fareTotal: fare,
          amountPaid: 0,
        }),
      })
    } catch (err) {
      setSaving(false)
      setSaveError(err instanceof Error ? err.message : 'Could not save this booking.')
      return
    }
    void captureLead(values.contactEmail, customerName)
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
      total: fare,
      currency: fareCurrency,
      pricedOffer: useBookingStore.getState().pricedOffer,
    })
    navigate(`/confirmation/${reference}`)
  }

  const inputClass = 'mt-1 w-full min-h-11 rounded-xl border border-slate-200 px-3 py-3 text-naall-ink'

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-naall-gold">Fare held {formatOfferCountdown(remaining)}</p>
          <h1 className="text-2xl font-bold text-naall-navy">Review & passengers</h1>
          <p className="mt-1 text-sm text-slate-600">
            {passengerSummary(search.passengers)} · {cabinLabel(search.cabin)} · {formatDate(search.departDate)}
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-bold text-naall-ink">Itinerary</h2>
          <p className="mb-3 text-sm font-semibold text-naall-navy">Outbound · {bookedOutbound.airline.name}</p>
          <Timeline segments={bookedOutbound.segments} />
          {bookedInbound ? (
            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="mb-3 text-sm font-semibold text-naall-navy">Return · {bookedInbound.airline.name}</p>
              <Timeline segments={bookedInbound.segments} />
            </div>
          ) : null}
          {isMulti
            ? selectedLegs.slice(1).map((leg, index) => (
                <div key={leg.id} className="mt-5 border-t border-slate-100 pt-5">
                  <p className="mb-3 text-sm font-semibold text-naall-navy">
                    Leg {index + 2} · {leg.airline.name}
                  </p>
                  <Timeline segments={leg.segments} />
                </div>
              ))
            : null}
          {fareRules ? (
            <div className="mt-5 grid gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
              <p>{fareRules.baggage?.handBaggage ? `Cabin: ${fareRules.baggage.handBaggage}` : 'Cabin bags: airline conditions'}</p>
              <p>{fareRules.baggage?.checkedBaggage ? `Checked: ${fareRules.baggage.checkedBaggage}` : 'Checked bags: see fare rules'}</p>
              <p>{fareRules.cancellationPolicy || (fareRules.refundable ? 'Refundable' : 'Non-refundable')}</p>
              <p>{fareRules.changePolicy || (fareRules.changeable ? 'Changes permitted' : 'Changes subject to airline rules')}</p>
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-bold text-naall-ink">Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-600">
              Email
              <input
                type="email"
                className={inputClass}
                {...form.register('contactEmail')}
                onBlur={(event) => void captureLead(event.target.value)}
              />
              {form.formState.errors.contactEmail ? (
                <span className="text-xs text-red-600">{form.formState.errors.contactEmail.message}</span>
              ) : null}
            </label>
            <label className="block text-sm font-medium text-slate-600">
              Phone
              <input type="tel" className={inputClass} {...form.register('contactPhone')} />
              {form.formState.errors.contactPhone ? (
                <span className="text-xs text-red-600">{form.formState.errors.contactPhone.message}</span>
              ) : null}
            </label>
          </div>
        </section>

        {fields.map((field, index) => (
          <section key={field.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-1 font-bold text-naall-ink">
              {typeLabel[field.type]} {index + 1}
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              {needsPassport
                ? 'Enter the name exactly as it appears on the passport.'
                : 'Domestic Nigeria flight — NIN or another local ID instead of a passport.'}
            </p>
            <input type="hidden" {...form.register(`passengers.${index}.type`)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-600">
                First name
                <input className={inputClass} {...form.register(`passengers.${index}.firstName`)} />
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Last name
                <input className={inputClass} {...form.register(`passengers.${index}.lastName`)} />
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Gender
                <select className={inputClass} {...form.register(`passengers.${index}.gender`)}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Date of birth
                <input type="date" className={inputClass} {...form.register(`passengers.${index}.dateOfBirth`)} />
              </label>
              <label className="block text-sm font-medium text-slate-600">
                Nationality
                <input className={inputClass} defaultValue="NG" {...form.register(`passengers.${index}.nationality`)} />
              </label>
              {needsPassport ? (
                <>
                  <label className="block text-sm font-medium text-slate-600">
                    Passport number
                    <input className={inputClass} {...form.register(`passengers.${index}.passportNumber`)} />
                  </label>
                  <label className="block text-sm font-medium text-slate-600">
                    Passport expiry
                    <input type="date" className={inputClass} {...form.register(`passengers.${index}.passportExpiry`)} />
                  </label>
                </>
              ) : (
                <>
                  <label className="block text-sm font-medium text-slate-600">
                    ID type
                    <select className={inputClass} {...form.register(`passengers.${index}.idDocumentType`)}>
                      {LOCAL_ID_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-600">
                    ID number
                    <input className={inputClass} {...form.register(`passengers.${index}.idDocumentNumber`)} />
                  </label>
                </>
              )}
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

        <label className="flex items-start gap-3 text-sm text-slate-600">
          <input type="checkbox" className="mt-1 accent-naall-navy" {...form.register('agreed')} />
          I accept the NAALL booking terms. Names and travel documents must match the ticket.
        </label>
        {form.formState.errors.agreed ? <p className="text-xs text-red-600">{form.formState.errors.agreed.message}</p> : null}

        <button
          type="submit"
          disabled={pricing || saving || Boolean(priceError)}
          className="w-full rounded-xl bg-naall-gold px-6 py-3 text-sm font-bold text-naall-deep hover:bg-naall-gold-light disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {pricing ? 'Revalidating fare…' : saving ? 'Saving booking…' : 'Continue'}
        </button>
        {saveError ? <p className="text-sm text-red-600">{saveError}</p> : null}
      </form>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
        <h2 className="mb-3 font-bold text-naall-navy">
          {holdAndFly && canHold ? brand.holdAndFly : 'Trip total'}
        </h2>
        <p className="text-sm text-slate-600">
          {origin.city} → {destination.city}
        </p>
        <p className="mt-2 text-sm text-slate-600">{selectedOutbound.airline.name} outbound</p>
        {selectedInbound ? <p className="text-sm text-slate-600">{selectedInbound.airline.name} return</p> : null}
        {bookedOutbound.baseFare ? (
          <p className="mt-3 text-xs text-slate-500">Base {formatMoney(bookedOutbound.baseFare, fareCurrency)}</p>
        ) : null}
        {bookedOutbound.taxes ? (
          <p className="text-xs text-slate-500">Taxes {formatMoney(bookedOutbound.taxes, fareCurrency)}</p>
        ) : null}
        <p className="mt-4 text-2xl font-bold text-naall-navy">{formatMoney(total, fareCurrency)}</p>
        {holdAndFly && canHold ? (
          <p className="mt-1 text-sm font-semibold text-naall-navy">Due now {formatMoney(deposit, fareCurrency)}</p>
        ) : null}
        {pricing ? <p className="mt-2 text-xs text-slate-500">Revalidating the live Amadeus fare…</p> : null}
        {priceNote ? <p className="mt-2 text-xs font-medium text-amber-800">{priceNote}</p> : null}
        {priceError ? <p className="mt-2 text-xs text-red-600">{priceError}</p> : null}
        <p className="mt-2 text-xs text-slate-500">
          Live Amadeus fare. Ticketing is not enabled on this account — after this step the reservation is saved unpaid on the NAALL desk until payment is collected.
        </p>
      </aside>
    </div>
  )
}
