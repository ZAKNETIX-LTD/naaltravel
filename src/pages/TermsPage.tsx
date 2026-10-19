import { Link } from 'react-router-dom'
import { brand } from '../lib/brand'

const updated = '19 October 2026'

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Terms & conditions</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: {updated}</p>
      <div className="mt-6 space-y-4 text-sm leading-7 text-slate-600">
        <p>
          These terms govern use of the {brand.name} website and mobile app (“Services”). By creating an
          account or making a reservation you agree to them. Contact:{' '}
          <a className="font-semibold text-naall-navy underline" href={`mailto:${brand.privacyEmail}`}>
            {brand.privacyEmail}
          </a>
          .
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">1. Who may use the Services</h2>
        <p>
          You must be at least 18 years old to create an account or complete a paid reservation. You are
          responsible for the accuracy of passenger names and travel documents.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">2. Nature of bookings</h2>
        <p>
          {brand.shortName} is a travel agency desk. Fares shown via Amadeus (or similar) are quotes. A paid
          reservation creates a <strong>desk booking</strong> with {brand.shortName}. It is not an airline
          ticket until the desk confirms ticketing with the carrier. Airline conditions of carriage apply
          once a ticket is issued.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">3. {brand.holdAndFly}</h2>
        <p>
          Where offered, a {brand.holdDepositPercent}% deposit may be taken on eligible refundable fares. The
          remaining balance is due at least {brand.holdBalanceDays} days before departure. Tickets are issued
          after full payment is confirmed. If the balance is unpaid by the deadline, the hold may be released
          under fare rules and desk policy.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">4. Payments</h2>
        <p>
          Card and supported payment methods are processed by <strong>Paystack</strong>. {brand.shortName}{' '}
          does not store full card numbers. Successful payment authorises the desk to process your reservation
          and send confirmation by email.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">5. Changes, refunds and cancellations</h2>
        <p>
          Changes, refunds and no-shows follow the operating carrier’s fare rules and conditions of carriage,
          plus any desk service fees disclosed at the time of change. Deposit refunds (if any) depend on the
          fare type and airline rules.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">6. Accounts</h2>
        <p>
          Keep your password confidential. You may delete your account in the app (Account → Delete account)
          or via our{' '}
          <Link to="/delete-account" className="font-semibold text-naall-navy underline">
            account deletion page
          </Link>
          . See our{' '}
          <Link to="/privacy" className="font-semibold text-naall-navy underline">
            privacy policy
          </Link>{' '}
          for what is removed and what may be retained for legal reasons.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">7. Acceptable use</h2>
        <p>
          Do not misuse the Services (fraud, scraping, interference, or submitting false passenger data). We
          may suspend accounts that breach these terms.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">8. Liability</h2>
        <p>
          To the fullest extent permitted by Nigerian law, {brand.shortName} is not liable for airline
          schedule changes, force majeure, immigration refusal, or losses arising from inaccurate information
          you supply. Nothing in these terms limits liability that cannot be limited by law.
        </p>

        <h2 className="pt-2 text-lg font-bold text-naall-navy">9. Governing law</h2>
        <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>
      </div>
    </div>
  )
}
