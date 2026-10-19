import { Link } from 'react-router-dom'
import { brand } from '../lib/brand'

const updated = '19 October 2026'

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-naall-navy sm:text-4xl">Privacy policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated: {updated}</p>
      <p className="mt-6 text-sm leading-7 text-slate-600">
        This policy explains how {brand.name} (“{brand.shortName}”, “we”, “us”) collects, uses and shares
        information when you use our website, the {brand.shortName} Android / iOS app, and related travel desk
        services. By using our services you agree to this policy.
      </p>

      <section className="mt-10 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">1. Who we are</h2>
        <p>
          {brand.name} (RC {brand.rc}) is a Nigerian travel agency. We arrange flights, Umrah packages and
          desk services such as {brand.holdAndFly}. Contact:{' '}
          <a className="font-semibold text-naall-navy underline" href={`mailto:${brand.privacyEmail}`}>
            {brand.privacyEmail}
          </a>{' '}
          or through our{' '}
          <Link to="/contact" className="font-semibold text-naall-navy underline">
            contact form
          </Link>
          .
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">2. Information we collect</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account data:</strong> name, email, phone number and password (stored hashed) when you
            register. Accounts are for users aged 18+.
          </li>
          <li>
            <strong>Booking & traveller data:</strong> passenger names, dates of birth, gender, nationality,
            ID or passport details, trip dates, routes, fare preferences and contact details needed to issue
            or hold tickets.
          </li>
          <li>
            <strong>Payment data:</strong> amount, currency, email and a payment reference when you pay a
            deposit or fare through <strong>Paystack</strong>. Card numbers are entered on Paystack’s
            checkout and are not stored on {brand.shortName} servers.
          </li>
          <li>
            <strong>Device storage (app):</strong> signed-in session token, and trip summaries you create,
            stored locally on your phone so you can view reservations offline.
          </li>
          <li>
            <strong>App & site usage:</strong> device type, approximate country, pages viewed, search
            criteria and crash or diagnostic logs to keep the service reliable.
          </li>
          <li>
            <strong>Communications:</strong> messages you send via contact, Umrah enquiry or account
            deletion forms.
          </li>
        </ul>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">3. How we use information</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>To search fares, create and manage desk reservations, and operate {brand.holdAndFly}.</li>
          <li>To process payments and confirm deposits with Paystack.</li>
          <li>To verify your identity, prevent fraud and secure accounts.</li>
          <li>To reply to enquiries and send booking-related notices (including itinerary email).</li>
          <li>To improve the app and website (aggregated analytics).</li>
          <li>To meet airline, immigration and accounting obligations.</li>
        </ul>
        <p>We do not sell your personal information. We do not use your data for unrelated advertising.</p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">4. Partners and sharing</h2>
        <p>We share data only as needed to provide the service, including with:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Global distribution / fare providers (for example Amadeus) to quote and price flights.</li>
          <li>Airlines and ground partners to ticket or change itineraries.</li>
          <li>
            <strong>Paystack</strong> (payment processor) when you pay a deposit or fare in the app or on
            the website.
          </li>
          <li>Hosting, email and analytics providers that process data on our instructions.</li>
          <li>Regulators or law enforcement when required by applicable law.</li>
        </ul>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">5. Retention</h2>
        <p>
          Account profile data is kept while your account is active. After you delete your account we remove
          or anonymise profile credentials within <strong>30 days</strong> (usually immediately when you
          confirm with your password). Booking, ticketing and financial records may be retained longer where
          Nigerian tax, airline or dispute rules require it (typically up to several years). Device logs are
          rotated on a shorter cycle. Local trip caches on your phone are cleared when you delete your
          account in the app.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">6. Security</h2>
        <p>
          We use HTTPS, hashed passwords and access controls on the desk systems. Payments run on Paystack’s
          secure checkout. No method of transmission is 100% secure; please use a strong unique password for
          your {brand.shortName} account.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">7. Your rights & account deletion</h2>
        <p>Subject to law, you may request access, correction or deletion of your personal data.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            In the iOS / Android app: Account → <strong>Delete account</strong> (password confirmation
            deletes immediately — required by the Apple App Store when account creation is offered).
          </li>
          <li>
            Web form:{' '}
            <Link to="/delete-account" className="font-semibold text-naall-navy underline">
              Account deletion
            </Link>
          </li>
          <li>
            Email:{' '}
            <a className="font-semibold text-naall-navy underline" href={`mailto:${brand.privacyEmail}`}>
              {brand.privacyEmail}
            </a>
          </li>
        </ul>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">8. Children</h2>
        <p>
          Our services are intended for adults. We do not knowingly create accounts for anyone under 18.
          Traveller details for minors are collected only as needed for a booking arranged by a parent or
          guardian.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">9. International transfers</h2>
        <p>
          Fare search, payments and ticketing partners may process data outside Nigeria (for example Amadeus
          and Paystack infrastructure). We use them only to fulfil your travel or payment request and expect
          appropriate safeguards from those providers.
        </p>
      </section>

      <section className="mt-8 space-y-3 text-sm leading-7 text-slate-600">
        <h2 className="text-lg font-bold text-naall-navy">10. Changes</h2>
        <p>
          We may update this policy. The “Last updated” date above will change when we do. Continued use of
          the services after an update means you accept the revised policy.
        </p>
      </section>
    </div>
  )
}
