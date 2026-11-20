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
    <ol className="space-y-2">
      {segments.map((segment, index) => (
        <li key={`${segment.flightNumber}-${index}`} className="flex gap-2">
          <div className="flex w-3 flex-col items-center">
            <span className="mt-1 size-2 rounded-full bg-naall-navy" />
            {index < segments.length - 1 ? <span className="w-px flex-1 bg-slate-200" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-naall-ink">
              {formatTime(segment.departAt)} {segment.from.code}
              <span className="mx-1.5 text-slate-400">→</span>
              {formatTime(segment.arriveAt)} {segment.to.code}
            </p>
            <p className="text-xs text-slate-500">
              {segment.airlineName || segment.airlineCode} · {segment.flightNumber}
              {segment.aircraft ? ` · ${segment.aircraft}` : ''} · {formatDuration(segment.durationMinutes)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function legSummary(offer: FlightOffer) {
  const first = offer.segments[0]
  const last = offer.segments[offer.segments.length - 1]
  if (!first || !last) return offer.airline.name
  const mins =
    offer.durationMinutes ||
    offer.segments.reduce((sum, segment) => sum + (segment.durationMinutes || 0), 0)
  return `${offer.airline.name} · ${first.from.code} ${formatTime(first.departAt)} → ${last.to.code} ${formatTime(last.arriveAt)}${mins ? ` · ${formatDuration(mins)}` : ''}`
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const outbound = useBookingStore((state) => state.outbound)
  const inbound = useBookingStore((state) => state.inbound)
  const selectedLegs = useBookingStore((state) => state.selectedLegs)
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
  const [itinOpen, setItinOpen] = useState(false)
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
    void captureLead(values.contactEmail, customerName)
    setSaving(false)
    navigate('/payment', {
      state: {
        draft: {
          reference,
          search,
          outbound: bookedOutbound,
          inbound: bookedInbound,
          extraLegs: isMulti ? selectedLegs.slice(1) : undefined,
          holdAndFly: canHold && holdAndFly,
          contactEmail: values.contactEmail,
          contactPhone: values.contactPhone,
          passengers: values.passengers,
          fareTotal: fare,
          currency: fareCurrency,
          originCode,
          destinationCode,
          originCity,
          destinationCity,
        },
      },
    })
  }

  const inputClass =
    'mt-0.5 w-full min-h-10 rounded-lg border border-slate-200 px-2.5 py-2 text-sm text-naall-ink'
  const fieldClass = 'block text-xs font-medium text-slate-600'
  const continueDisabled = pricing || saving || Boolean(priceError)
  const continueLabel = pricing ? 'Revalidating fare…' : saving ? 'Preparing…' : 'Continue to payment'

  const itineraryLegs: Array<{ key: string; label: string; offer: FlightOffer }> = [
    { key: bookedOutbound.id, label: 'Outbound', offer: bookedOutbound },
    ...(bookedInbound ? [{ key: bookedInbound.id, label: 'Return', offer: bookedInbound }] : []),
    ...(isMulti
      ? selectedLegs.slice(1).map((leg, index) => ({
          key: leg.id,
          label: `Leg ${index + 2}`,
          offer: leg,
        }))
      : []),
  ]

  function passengerFields(index: number) {
    return (
      <div className="grid gap-2 sm:grid-cols-3">
        <label className={fieldClass}>
          First name
          <input className={inputClass} {...form.register(`passengers.${index}.firstName`)} />
        </label>
        <label className={fieldClass}>
          Last name
          <input className={inputClass} {...form.register(`passengers.${index}.lastName`)} />
        </label>
        <label className={fieldClass}>
          Gender
          <select className={inputClass} {...form.register(`passengers.${index}.gender`)}>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className={fieldClass}>
          Date of birth
          <input type="date" className={inputClass} {...form.register(`passengers.${index}.dateOfBirth`)} />
        </label>
        <label className={fieldClass}>
          Nationality
          <input className={inputClass} defaultValue="NG" {...form.register(`passengers.${index}.nationality`)} />
        </label>
        {needsPassport ? (
          <>
            <label className={fieldClass}>
              Passport number
              <input className={inputClass} {...form.register(`passengers.${index}.passportNumber`)} />
            </label>
            <label className={fieldClass}>
              Passport expiry
              <input type="date" className={inputClass} {...form.register(`passengers.${index}.passportExpiry`)} />
            </label>
          </>
        ) : (
          <>
            <label className={fieldClass}>
              ID type
              <select className={inputClass} {...form.register(`passengers.${index}.idDocumentType`)}>
                {LOCAL_ID_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={`${fieldClass} sm:col-span-2`}>
              ID number
              <input className={inputClass} {...form.register(`passengers.${index}.idDocumentNumber`)} />
            </label>
          </>
        )}
      </div>
    )
  }

  const agreed = form.watch('agreed')

  function renderHoldAndTerms() {
    return (
      <div className="space-y-2.5">
        {canHold ? (
          <label className="flex items-start gap-2 rounded-lg border border-naall-gold/40 bg-amber-50 px-2.5 py-2 text-xs leading-snug text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5 accent-naall-navy"
              checked={holdAndFly}
              onChange={(event) => setHoldAndFly(event.target.checked)}
            />
            <span>
              <span className="font-bold text-naall-navy">{brand.holdAndFly}</span>
              {' — '}
              {formatMoney(deposit, fareCurrency)} now ({brand.holdDepositPercent}%), balance ≥
              {brand.holdBalanceDays} days before departure.
            </span>
          </label>
        ) : (
          <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-xs text-slate-600">
            {brand.holdAndFly} needs refundable fares.
          </p>
        )}
        <label className="flex items-start gap-2 text-xs leading-snug text-slate-600">
          <input
            type="checkbox"
            className="mt-0.5 accent-naall-navy"
            checked={Boolean(agreed)}
            onChange={(event) =>
              form.setValue('agreed', event.target.checked, { shouldValidate: true, shouldDirty: true })
            }
          />
          I accept NAALL terms. Names and documents must match the ticket.
        </label>
        {form.formState.errors.agreed ? (
          <p className="text-xs text-red-600">{form.formState.errors.agreed.message}</p>
        ) : null}
        {saveError ? <p className="text-xs text-red-600">{saveError}</p> : null}
      </div>
    )
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-5 px-4 py-5 pb-28 lg:grid-cols-[1fr_300px] lg:pb-5">
      <form id="checkout-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-naall-gold">
            Fare held {formatOfferCountdown(remaining)}
          </p>
          <h1 className="text-xl font-bold text-naall-navy sm:text-2xl">Review & passengers</h1>
          <p className="text-sm text-slate-600">
            {passengerSummary(search.passengers)} · {cabinLabel(search.cabin)} · {formatDate(search.departDate)}
          </p>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-naall-ink">Itinerary</h2>
              <ul className="mt-1 space-y-0.5">
                {itineraryLegs.map((leg) => (
                  <li key={leg.key} className="truncate text-xs text-slate-600">
                    <span className="font-semibold text-naall-navy">{leg.label}</span> · {legSummary(leg.offer)}
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => setItinOpen((open) => !open)}
              className="shrink-0 text-xs font-semibold text-naall-navy underline-offset-2 hover:underline"
            >
              {itinOpen ? 'Hide details' : 'Show details'}
            </button>
          </div>
          {itinOpen ? (
            <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
              {itineraryLegs.map((leg) => (
                <div key={`${leg.key}-detail`}>
                  <p className="mb-1.5 text-xs font-semibold text-naall-navy">
                    {leg.label} · {leg.offer.airline.name}
                  </p>
                  <Timeline segments={leg.offer.segments} />
                </div>
              ))}
              {fareRules ? (
                <div className="grid gap-1 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600 sm:grid-cols-2">
                  <p>
                    {fareRules.baggage?.handBaggage
                      ? `Cabin: ${fareRules.baggage.handBaggage}`
                      : 'Cabin bags: airline conditions'}
                  </p>
                  <p>
                    {fareRules.baggage?.checkedBaggage
                      ? `Checked: ${fareRules.baggage.checkedBaggage}`
                      : 'Checked bags: see fare rules'}
                  </p>
                  <p>
                    {fareRules.cancellationPolicy || (fareRules.refundable ? 'Refundable' : 'Non-refundable')}
                  </p>
                  <p>
                    {fareRules.changePolicy ||
                      (fareRules.changeable ? 'Changes permitted' : 'Changes subject to airline rules')}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {fields.map((field, index) => (
          <section key={field.id} className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
            <h2 className="text-sm font-bold text-naall-ink">
              {index === 0
                ? `Contact & ${typeLabel[field.type]} ${index + 1}`
                : `${typeLabel[field.type]} ${index + 1}`}
            </h2>
            <p className="mb-2 text-[11px] text-slate-500">
              {needsPassport
                ? 'Name exactly as on the passport.'
                : 'Domestic Nigeria — NIN or local ID instead of passport.'}
            </p>
            {index === 0 ? (
              <div className="mb-2 grid gap-2 sm:grid-cols-2">
                <label className={fieldClass}>
                  Email
                  <input
                    type="email"
                    className={inputClass}
                    {...form.register('contactEmail')}
                    onBlur={(event) => void captureLead(event.target.value)}
                  />
                  {form.formState.errors.contactEmail ? (
                    <span className="text-[11px] text-red-600">{form.formState.errors.contactEmail.message}</span>
                  ) : null}
                </label>
                <label className={fieldClass}>
                  Phone
                  <input type="tel" className={inputClass} {...form.register('contactPhone')} />
                  {form.formState.errors.contactPhone ? (
                    <span className="text-[11px] text-red-600">{form.formState.errors.contactPhone.message}</span>
                  ) : null}
                </label>
              </div>
            ) : null}
            <input type="hidden" {...form.register(`passengers.${index}.type`)} />
            {passengerFields(index)}
          </section>
        ))}

        <div className="lg:hidden">{renderHoldAndTerms()}</div>
      </form>

      <aside className="hidden h-fit rounded-xl border border-slate-200 bg-white p-4 lg:sticky lg:top-20 lg:block">
        <h2 className="mb-2 text-sm font-bold text-naall-navy">
          {holdAndFly && canHold ? brand.holdAndFly : 'Trip total'}
        </h2>
        <p className="text-xs text-slate-600">
          {origin.city} → {destination.city}
        </p>
        <p className="mt-1 text-xs text-slate-600">{selectedOutbound.airline.name}</p>
        {selectedInbound ? <p className="text-xs text-slate-600">{selectedInbound.airline.name} return</p> : null}
        {bookedOutbound.baseFare ? (
          <p className="mt-2 text-[11px] text-slate-500">Base {formatMoney(bookedOutbound.baseFare, fareCurrency)}</p>
        ) : null}
        {bookedOutbound.taxes ? (
          <p className="text-[11px] text-slate-500">Taxes {formatMoney(bookedOutbound.taxes, fareCurrency)}</p>
        ) : null}
        <p className="mt-3 text-2xl font-bold text-naall-navy">{formatMoney(total, fareCurrency)}</p>
        {holdAndFly && canHold ? (
          <p className="mt-0.5 text-sm font-semibold text-naall-navy">Due now {formatMoney(deposit, fareCurrency)}</p>
        ) : null}
        {pricing ? <p className="mt-1 text-[11px] text-slate-500">Revalidating fare…</p> : null}
        {priceNote ? <p className="mt-1 text-[11px] font-medium text-amber-800">{priceNote}</p> : null}
        {priceError ? <p className="mt-1 text-[11px] text-red-600">{priceError}</p> : null}
        <p className="mt-2 text-[11px] leading-snug text-slate-500">
          Pay with Paystack. Desk reservation only — tickets issued later by {brand.shortName}.
        </p>
        <div className="mt-3 border-t border-slate-100 pt-3">{renderHoldAndTerms()}</div>
        <button
          type="submit"
          form="checkout-form"
          disabled={continueDisabled}
          className="mt-3 w-full rounded-xl bg-naall-gold px-4 py-2.5 text-sm font-bold text-naall-deep hover:bg-naall-gold-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {continueLabel}
        </button>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-slate-500">
              {originCode} → {destinationCode}
            </p>
            <p className="text-lg font-bold text-naall-navy">{formatMoney(total, fareCurrency)}</p>
            {holdAndFly && canHold ? (
              <p className="text-[11px] font-semibold text-naall-navy">Due now {formatMoney(deposit, fareCurrency)}</p>
            ) : null}
          </div>
          <button
            type="submit"
            form="checkout-form"
            disabled={continueDisabled}
            className="shrink-0 rounded-xl bg-naall-gold px-4 py-2.5 text-sm font-bold text-naall-deep disabled:opacity-60"
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
