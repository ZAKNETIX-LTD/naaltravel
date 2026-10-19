import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminGate } from './admin/AdminGate'
import { AdminLayout } from './admin/AdminLayout'
import { BookingDetailPage } from './admin/pages/BookingDetailPage'
import { BookingsDeskPage } from './admin/pages/BookingsDeskPage'
import { CommissionPage } from './admin/pages/CommissionPage'
import { DeparturesPage } from './admin/pages/DeparturesPage'
import { EnquiriesPage } from './admin/pages/EnquiriesPage'
import { LogsPage } from './admin/pages/LogsPage'
import { OverviewPage } from './admin/pages/OverviewPage'
import { PaystackPage } from './admin/pages/PaystackPage'
import { PromoPage } from './admin/pages/PromoPage'
import { PushAlertsPage } from './admin/pages/PushAlertsPage'
import { QueuePage } from './admin/pages/QueuePage'
import { RefundsPage } from './admin/pages/RefundsPage'
import { ReportsPage } from './admin/pages/ReportsPage'
import { UmrahPackagesPage } from './admin/pages/UmrahPackagesPage'
import { UnpaidLeadsPage } from './admin/pages/UnpaidLeadsPage'
import { UsersPage } from './admin/pages/UsersPage'
import { VisitorsPage } from './admin/pages/VisitorsPage'
import { AppLayout } from './components/layout/AppLayout'
import { AboutPage } from './pages/AboutPage'
import { BookingsPage } from './pages/BookingsPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { ConfirmationPage } from './pages/ConfirmationPage'
import { PaymentPage } from './pages/PaymentPage'
import { PaymentReturnPage } from './pages/PaymentReturnPage'
import { ContactPage } from './pages/ContactPage'
import { HoldAndFlyPage } from './pages/HoldAndFlyPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { DeleteAccountPage } from './pages/DeleteAccountPage'
import { SearchResultsPage } from './pages/SearchResultsPage'
import { TermsPage } from './pages/TermsPage'
import { UmrahPage } from './pages/UmrahPage'

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminGate />}>
        <Route element={<AdminLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="queue" element={<QueuePage />} />
          <Route path="bookings" element={<BookingsDeskPage />} />
          <Route path="bookings/:id" element={<BookingDetailPage />} />
          <Route path="departures" element={<DeparturesPage />} />
          <Route path="refunds" element={<RefundsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="unpaid" element={<UnpaidLeadsPage />} />
          <Route path="paystack" element={<PaystackPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="visitors" element={<VisitorsPage />} />
          <Route path="logs" element={<LogsPage />} />
          <Route path="umrah" element={<UmrahPackagesPage />} />
          <Route path="enquiries" element={<EnquiriesPage />} />
          <Route path="promo" element={<PromoPage />} />
          <Route path="push" element={<PushAlertsPage />} />
          <Route path="commission" element={<CommissionPage />} />
          <Route path="sabre" element={<Navigate to="/admin/queue" replace />} />
        </Route>
      </Route>
      <Route path="/payment-return" element={<PaymentReturnPage />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/flights" element={<SearchResultsPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/payment" element={<PaymentPage />} />
        <Route path="/confirmation/:reference" element={<ConfirmationPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/hold-and-fly" element={<HoldAndFlyPage />} />
        <Route path="/umrah" element={<UmrahPage />} />
        <Route path="/hotels" element={<Navigate to="/umrah" replace />} />
        <Route path="/who-we-are" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/delete-account" element={<DeleteAccountPage />} />
        <Route path="/account-deletion" element={<DeleteAccountPage />} />
      </Route>
    </Routes>
  )
}
