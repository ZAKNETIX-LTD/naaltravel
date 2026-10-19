import type { UmrahNights } from '../types/umrah'

export type StaffRole = 'user' | 'admin'

export type BookingKind = 'flight' | 'hotel'
export type BookingStatus = 'pending' | 'confirmed' | 'ticketed' | 'cancelled' | 'failed'
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'abandoned'

export type RefundStatus = 'none' | 'requested' | 'refunded' | 'voided'

export type DeskPassenger = {
  firstName: string
  lastName: string
  type: 'adult' | 'child' | 'infant'
}

export type DeskRemark = {
  id: string
  bookingId: string
  kind: 'remark' | 'payment' | 'ticket' | 'refund' | 'system'
  message: string
  actor: string
  createdAt: string
}

export type DeskBooking = {
  id: string
  reference: string
  pnr: string
  kind: BookingKind
  status: BookingStatus
  paymentStatus: PaymentStatus
  customerName: string
  email: string
  phone: string
  route: string
  origin: string
  destination: string
  departDate: string
  returnDate: string
  cabin: string
  amount: number
  currency?: string
  paymentRef: string
  airline: string
  orderId: string
  ticketNumbers: string[]
  hotelName: string
  passengers: DeskPassenger[]
  itinerary?: Array<{
    direction?: string
    from?: string
    to?: string
    fromCity?: string
    toCity?: string
    departAt?: string
    arriveAt?: string
    flightNumber?: string
    airlineCode?: string
    airlineName?: string
    cabin?: string
    baggage?: string
  }>
  createdAt: string
  lastSyncedAt: string
  notes: string
  holdAndFly: boolean
  fareTotal: number
  amountPaid: number
  balanceDue: number
  refundStatus: RefundStatus
  paidAt?: string
  reason?: string
}

export type DeskUser = {
  id: string
  name: string
  email: string
  role: StaffRole
  joinedAt: string
}

export type VisitorChannel = 'web' | 'ios' | 'android'
export type VisitorSector = 'flights' | 'umrah' | 'hotels' | 'visa' | 'cars' | 'holidays' | 'site'
export type VisitorIdentity = 'guest' | 'contact' | 'user'

export type DeskVisitor = {
  id: string
  at: string
  channel: VisitorChannel
  sector: VisitorSector
  page: string
  identity: VisitorIdentity
  name: string
  email: string
  country: string
}

export type LeadStage =
  | 'started'
  | 'payment'
  | 'hotel-enquiry'
  | 'hotel-payment'
  | 'paid'
  | 'unpaid'
  | 'failed'

export type DeskLead = {
  id: string
  stage: LeadStage
  name: string
  email: string
  phone: string
  detail: string
  amount: number
  createdAt: string
}

export type PaystackStatus = 'success' | 'abandoned' | 'failed'
export type DeskPayment = {
  id: string
  reference: string
  status: PaystackStatus
  amount: number
  email: string
  bookingId: string
  createdAt: string
}

export type PriceWatch = {
  id: string
  from: string
  to: string
  trip: 'oneway' | 'roundtrip'
  departDate: string
  returnDate: string
  cabin: string
  travellers: number
  airline: string
  targetPrice: number
  lastFare: number
  lastCheckedAt: string
  active: boolean
  autoBook: boolean
  passengerName: string
  contactEmails: string
}

export type LogSeverity = 'info' | 'warn' | 'error'
export type LogType = 'login' | 'booking' | 'payment' | 'system' | 'admin'
export type DeskLog = {
  id: string
  at: string
  createdAt?: string
  type: LogType
  severity: LogSeverity
  message: string
  actor: string
}

export type UmrahTier = 'economy' | 'luxury' | 'premium'
export type DeskUmrahPackage = {
  id: string
  title: string
  location: string
  tier: UmrahTier
  price: number
  duration: string
  nights: UmrahNights
  flightsIncluded: boolean
  includes: string[]
  hotelInfo: string
  description: string
  image: string
  active: boolean
  recommended: boolean
  origins: string[]
  makkahNights: number
  madinahNights: number
  stars: 3 | 4 | 5
}

export type EnquiryStatus = 'pending' | 'contacted' | 'closed'
export type DeskEnquiry = {
  id: string
  name: string
  email: string
  phone: string
  travellers: number
  packageId: string
  packageName: string
  message: string
  visaUploaded: boolean
  status: EnquiryStatus
  createdAt: string
}

export type HomePopup = {
  enabled: boolean
  title: string
  message: string
  code: string
  buttonText: string
  buttonLink: string
  dismissHours: number
  maxPerDay: number
  delaySeconds: number
}

export type PromoBanner = {
  id: string
  title: string
  image: string
  link: string
  visible: boolean
  order: number
}

export type PushAudience = 'all' | 'promo' | 'user'
export type PushSend = {
  id: string
  at: string
  title: string
  message: string
  screen: string
  audience: PushAudience
  userEmail: string
  matched: number
}

export type CommissionSettings = {
  enabled: boolean
  flightsPercent: number
  hotelsPercent?: number
}

export type AdminStateData = {
  bookings: DeskBooking[]
  users: DeskUser[]
  visitors: DeskVisitor[]
  leads: DeskLead[]
  payments: DeskPayment[]
  watches: PriceWatch[]
  logs: DeskLog[]
  packages: DeskUmrahPackage[]
  enquiries: DeskEnquiry[]
  popup: HomePopup
  banners: PromoBanner[]
  pushes: PushSend[]
  commission: CommissionSettings
  lastRefreshedAt: string
}
