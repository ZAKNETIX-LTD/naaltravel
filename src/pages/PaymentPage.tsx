import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Lock, ShieldCheck } from 'lucide-react'
import { api } from '../lib/api'
import { brand } from '../lib/brand'
import { formatMoney } from '../lib/format'
import { holdDeposit } from '../lib/pricing'
import { useBookingStore } from '../store/bookingStore'
import { generatePaystackReference, loadPaystackScript, PAYSTACK_CURRENCY } from '../config/paystack'
import { ReservationTicket } from '../components/booking/ReservationTicket'
import { buildItinerarySnapshot } from '../lib/itinerarySnapshot'
import type { FlightOffer, FlightSearch, PassengerDetails } from '../types/flight'

export type PaymentDraft = {
  reference: string
  search: FlightSearch
  outbound: FlightOffer
  inbound?: FlightOffer | null
  extraLegs?: FlightOffer[]
  holdAndFly: boolean
  contactEmail: string
  contactPhone: string
  passengers: PassengerDetails[]
  fareTotal: number
  currency: string
  originCode: string
  destinationCode: string
  originCity: string
  destinationCity: string
}

type PayConfig = {
  paystackEnabled: boolean
  publicKey: string | null
  currency: string
  emailEnabled: boolean
}

export function PaymentPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const draft = (location.state as { draft?: PaymentDraft } | null)?.draft
  const addBooking = useBookingStore((state) => state.addBooking)

  const [config, setConfig] = useState<PayConfig | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void api<PayConfig>('/api/payments/config')
      .then(setConfig)
      .catch(() =>
        setConfig({
          paystackEnabled: Boolean(import.meta.env.VITE_PAYSTACK_PUBLIC_KEY),
          publicKey: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || null,
          currency: PAYSTACK_CURRENCY,
          emailEnabled: false,
        }),
      )
    void loadPaystackScript().catch(() => undefined)
  }, [])

  const chargeAmount = useMemo(() => {
    if (!draft) return 0
    if (draft.holdAndFly) return holdDeposit(draft.fareTotal, brand.holdDepositPercent)
    return draft.fareTotal
  }, [draft])

  if (!draft) {
    return <Navigate to="/checkout" replace />
  }

  // Narrow for async callbacks — `draft` from the store can widen again after await.
  const checkout = draft

  const publicKey = config?.publicKey || import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || ''
  const paystackReady = Boolean(config?.paystackEnabled !== false && publicKey)
  const balanceLater = Math.max(0, checkout.fareTotal - chargeAmount)

  async function finishAfterPay(paymentReference: string) {
    setConfirming(true)
    setError('')
    try {
      const result = await api<{
        booking: {
          reference: string
          pnr?: string
          paymentRef?: string
          ticketNumbers?: string[]
        }
        emailSent?: boolean
        airlineBooked?: boolean
        msg?: string
      }>('/api/bookings/complete', {
        method: 'POST',
        body: JSON.stringify({
          reference: checkout.reference,
          paymentReference,
          customerName: `${checkout.passengers[0]?.firstName || ''} ${checkout.passengers[0]?.lastName || ''}`.trim(),
          email: checkout.contactEmail,
          phone: checkout.contactPhone,
          route: `${checkout.originCity} → ${checkout.destinationCity}`,
          origin: checkout.originCode,
          destination: checkout.destinationCode,
          departDate: checkout.search.departDate,
          returnDate: checkout.search.returnDate || '',
          cabin: checkout.search.cabin,
          amount: chargeAmount,
          chargeAmount,
          currency: checkout.currency || PAYSTACK_CURRENCY,
          airline: checkout.outbound.airline.name,
          passengers: checkout.passengers,
          itinerary: buildItinerarySnapshot({
            outbound: checkout.outbound,
            inbound: checkout.inbound,
            extraLegs: checkout.extraLegs,
          }),
          notes: checkout.holdAndFly ? `${brand.holdAndFly} deposit paid via Paystack` : 'Paid via Paystack',
          holdAndFly: checkout.holdAndFly,
          fareTotal: checkout.fareTotal,
          pricedOffer: useBookingStore.getState().pricedOffer || checkout.outbound?.raw || null,
        }),
      })

      const bookedRef = result.booking.reference || checkout.reference
      addBooking({
        reference: bookedRef,
        createdAt: new Date().toISOString(),
        search: checkout.search,
        outbound: checkout.outbound,
        inbound: checkout.inbound || null,
        extraLegs: checkout.extraLegs,
        holdAndFly: checkout.holdAndFly,
        contactEmail: checkout.contactEmail,
        contactPhone: checkout.contactPhone,
        passengers: checkout.passengers,
        total: checkout.fareTotal,
        currency: checkout.currency,
        pricedOffer: useBookingStore.getState().pricedOffer,
        pnr: result.booking.pnr || '',
        paymentRef: result.booking.paymentRef || paymentReference,
        ticketNumbers: result.booking.ticketNumbers || [],
      })

      navigate(`/confirmation/${bookedRef}`, {
        replace: true,
        state: {
          paid: true,
          emailSent: Boolean(result.emailSent),
          holdAndFly: checkout.holdAndFly,
          pnr: result.booking.pnr || '',
          paymentRef: result.booking.paymentRef || paymentReference,
          ticketNumbers: result.booking.ticketNumbers || [],
        },
      })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Payment was received but seats could not be confirmed. If you were not refunded automatically, contact the desk with your Paystack reference.',
      )
      setConfirming(false)
      setProcessing(false)
    }
  }

  async function payWithPaystack() {
    if (!agreed) {
      setError('Accept the terms to continue.')
      return
    }
    if (!paystackReady) {
      setError('Paystack is not configured yet. Add PAYSTACK_PUBLIC_KEY on the server / VITE_PAYSTACK_PUBLIC_KEY.')
      return
    }
    setError('')
    setProcessing(true)
    try {
      await loadPaystackScript()
      if (!window.PaystackPop) throw new Error('Paystack could not load. Check your network and try again.')
      const ref = generatePaystackReference('NL')
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email: checkout.contactEmail,
        amount: Math.round(chargeAmount * 100),
        currency: PAYSTACK_CURRENCY,
        ref,
        metadata: {
          custom_fields: [
            { display_name: 'NAALL reference', variable_name: 'naall_reference', value: checkout.reference },
            {
              display_name: 'Route',
              variable_name: 'route',
              value: `${checkout.originCode}-${checkout.destinationCode}`,
            },
          ],
        },
        onClose: () => {
          setProcessing(false)
        },
        callback: (response: { reference?: string }) => {
          void finishAfterPay(response.reference || ref)
        },
      })
      handler.openIframe()
    } catch (err) {
      setProcessing(false)
      setError(err instanceof Error ? err.message : 'Could not open Paystack.')
    }
  }

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(201,162,39,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_right,_rgba(0,48,135,0.08),_transparent_45%)]" />
      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_380px] lg:py-12">
        <div className="space-y-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.22em] text-naall-gold uppercase">Step 2 · Pay</p>
            <h1 className="font-display mt-2 text-3xl tracking-tight text-naall-navy sm:text-4xl">Secure payment</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
              Pay with Paystack. We only confirm your booking after the airline accepts the seats. If seats cannot be
              confirmed, your payment is refunded automatically.
            </p>
          </div>

          {confirming ? (
            <div className="overflow-hidden rounded-[1.5rem] border border-naall-navy/10 bg-white p-10 text-center shadow-[0_20px_50px_-28px_rgba(0,26,71,0.35)]">
              <div className="mx-auto mb-5 size-12 animate-spin rounded-full border-[3px] border-naall-navy/20 border-t-naall-gold" />
              <p className="font-display text-xl text-naall-navy">Payment received</p>
              <p className="mt-2 text-sm text-slate-600">
                Confirming seats with the airline… If this fare is gone, we refund you and no booking is created.
              </p>
            </div>
          ) : (
            <section className="overflow-hidden rounded-[1.5rem] border border-naall-navy/10 bg-white shadow-[0_20px_50px_-28px_rgba(0,26,71,0.35)]">
              <div className="h-1.5 bg-linear-to-r from-naall-gold via-naall-gold-light to-naall-gold" />
              <div className="p-5 sm:p-7">
                <div className="mb-5 flex items-start gap-3 rounded-2xl bg-emerald-50/90 px-4 py-3.5 text-sm text-emerald-900 ring-1 ring-emerald-200/80">
                  <Lock className="mt-0.5 size-4 shrink-0" />
                  <p>
                    Card payments are processed securely by Paystack. {brand.shortName} never stores your card details.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void payWithPaystack()}
                  disabled={processing || !agreed}
                  className={`mb-5 flex w-full items-center justify-between rounded-2xl border-2 px-4 py-4 text-left transition ${
                    agreed
                      ? 'border-naall-navy bg-naall-navy/[0.04] shadow-[inset_0_0_0_1px_rgba(0,48,135,0.06)]'
                      : 'border-slate-200 opacity-80'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-naall-deep text-[10px] font-extrabold tracking-wide text-naall-gold-light">
                      PS
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-naall-navy">Paystack</span>
                      <span className="text-xs text-slate-500">Cards · USSD · bank transfer</span>
                    </span>
                  </span>
                  <span className="font-mono text-sm font-bold text-naall-navy">
                    {formatMoney(chargeAmount, draft.currency)}
                  </span>
                </button>

                <label className="flex items-start gap-3 text-sm leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-naall-navy"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <span>
                    I agree to the{' '}
                    <Link to="/terms" className="font-semibold text-naall-navy underline underline-offset-2">
                      terms
                    </Link>{' '}
                    and understand seats are only confirmed if the airline accepts this fare. Unconfirmed attempts are
                    refunded.
                  </span>
                </label>

                {error ? (
                  <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 ring-1 ring-red-100">
                    {error}
                  </p>
                ) : null}

                <button
                  type="button"
                  disabled={processing || confirming || !agreed}
                  onClick={() => void payWithPaystack()}
                  className="mt-6 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-naall-navy px-5 py-3.5 text-sm font-bold text-white shadow-[0_14px_32px_-14px_rgba(0,48,135,0.65)] transition hover:bg-naall-blue disabled:opacity-55"
                >
                  <ShieldCheck className="size-4" />
                  {processing ? 'Opening Paystack…' : `Pay ${formatMoney(chargeAmount, draft.currency)}`}
                </button>

                <button
                  type="button"
                  className="mt-4 w-full text-center text-sm font-semibold text-slate-500 transition hover:text-naall-navy"
                  onClick={() => navigate('/checkout')}
                >
                  ← Back to travellers
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ReservationTicket
            reference={draft.reference}
            originCode={draft.originCode}
            destinationCode={draft.destinationCode}
            originCity={draft.originCity}
            destinationCity={draft.destinationCity}
            departDate={draft.search.departDate}
            returnDate={draft.search.returnDate || undefined}
            airline={draft.outbound.airline.name}
            cabin={draft.search.cabin}
            passengers={draft.passengers}
            fareTotal={draft.fareTotal}
            amountPaid={chargeAmount}
            balanceDue={balanceLater}
            currency={draft.currency}
            holdAndFly={draft.holdAndFly}
            email={draft.contactEmail}
            outbound={draft.outbound}
            inbound={draft.inbound}
            className="scale-[0.98] origin-top"
          />
          <p className="px-1 text-center text-[11px] leading-relaxed text-slate-500">
            Preview of your desk pass · Issued after Paystack confirms payment
          </p>
        </aside>
      </div>
    </div>
  )
}
