import { addDays, format } from 'date-fns'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BookingRecord, FlightOffer, FlightSearch, MultiCityLeg } from '../types/flight'

function todayIso() {
  return format(new Date(), 'yyyy-MM-dd')
}

function defaultLegs(): MultiCityLeg[] {
  return [
    {
      from: null,
      to: null,
      date: todayIso(),
    },
    {
      from: null,
      to: null,
      date: format(addDays(new Date(), 3), 'yyyy-MM-dd'),
    },
  ]
}

const defaultSearch = (): FlightSearch => {
  return {
    tripType: 'oneway',
    from: null,
    to: null,
    departDate: todayIso(),
    returnDate: '',
    cabin: 'economy',
    passengers: { adults: 1, children: 0, infants: 0 },
    flexibleDates: false,
    legs: defaultLegs(),
  }
}

type BookingState = {
  search: FlightSearch
  outbound: FlightOffer | null
  inbound: FlightOffer | null
  selectedLegs: FlightOffer[]
  bookings: BookingRecord[]
  pricedOffer: unknown | null
  offerLockedAt: number | null
  setSearch: (partial: Partial<FlightSearch>) => void
  replaceSearch: (search: FlightSearch) => void
  selectOutbound: (flight: FlightOffer | null) => void
  selectInbound: (flight: FlightOffer | null) => void
  setSelectedLeg: (index: number, flight: FlightOffer | null) => void
  setPricedOffer: (offer: unknown | null) => void
  addBooking: (booking: BookingRecord) => void
}

export const useBookingStore = create<BookingState>()(
  persist(
    (set) => ({
      search: defaultSearch(),
      outbound: null,
      inbound: null,
      selectedLegs: [],
      bookings: [],
      pricedOffer: null,
      offerLockedAt: null,
      setSearch: (partial) =>
        set((state) => ({
          search: { ...state.search, ...partial },
          pricedOffer: null,
        })),
      replaceSearch: (search) => set({ search, outbound: null, inbound: null, selectedLegs: [], pricedOffer: null }),
      selectOutbound: (flight) => set({ outbound: flight, pricedOffer: null }),
      selectInbound: (flight) => set({ inbound: flight }),
      setSelectedLeg: (index, flight) =>
        set((state) => {
          if (!flight) return { selectedLegs: state.selectedLegs.slice(0, index), pricedOffer: null }
          const next = state.selectedLegs.slice(0, index)
          next[index] = flight
          return { selectedLegs: next, pricedOffer: null }
        }),
      setPricedOffer: (offer) => set({ pricedOffer: offer }),
      addBooking: (booking) =>
        set((state) => ({ bookings: [booking, ...state.bookings] })),
    }),
    {
      name: 'naall-booking-v2',
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<BookingState> | undefined
        if (!persisted) return currentState
        return {
          ...currentState,
          ...persisted,
          search: {
            ...currentState.search,
            ...persisted.search,
            cabin: persisted.search?.cabin === 'premium' ? 'economy' : persisted.search?.cabin ?? currentState.search.cabin,
            flexibleDates: persisted.search?.flexibleDates ?? false,
            legs:
              persisted.search?.legs && persisted.search.legs.length > 0
                ? persisted.search.legs
                : currentState.search.legs,
          },
          selectedLegs: persisted.selectedLegs ?? [],
          bookings: persisted.bookings ?? [],
          pricedOffer: persisted.pricedOffer ?? null,
          offerLockedAt: persisted.offerLockedAt ?? null,
        }
      },
      partialize: (state) => ({
        search: state.search,
        outbound: state.outbound,
        inbound: state.inbound,
        selectedLegs: state.selectedLegs,
        bookings: state.bookings,
        pricedOffer: state.pricedOffer,
        offerLockedAt: state.offerLockedAt,
      }),
    },
  ),
)
