import { useNavigate } from 'react-router-dom'
import { airportByCode } from '../data/airports'
import { useBookingStore } from '../store/bookingStore'
import type { Airport, FlightSearch } from '../types/flight'

function emptyPassengers(search: FlightSearch) {
  return search.passengers.adults ? search.passengers : { adults: 1, children: 0, infants: 0 }
}

export function useOpenDeal() {
  const navigate = useNavigate()
  const search = useBookingStore((state) => state.search)
  const replaceSearch = useBookingStore((state) => state.replaceSearch)
  const selectOutbound = useBookingStore((state) => state.selectOutbound)
  const selectInbound = useBookingStore((state) => state.selectInbound)

  return (input: {
    from: string
    to: string
    departDate: string
    returnDate: string
    extraStops?: string[]
    midDate?: string
  }) => {
    const from = airportByCode(input.from)
    const to = airportByCode(input.to)
    if (!from || !to) return

    const extra = (input.extraStops ?? [])
      .map((code) => airportByCode(code))
      .filter((airport): airport is Airport => Boolean(airport))

    const next: FlightSearch =
      extra.length > 0
        ? {
            ...search,
            tripType: 'multicity',
            from,
            to: extra[extra.length - 1] ?? to,
            departDate: input.departDate,
            returnDate: '',
            passengers: emptyPassengers(search),
            flexibleDates: false,
            legs: [
              { from, to, date: input.departDate },
              { from: to, to: extra[0], date: input.midDate || input.returnDate },
            ],
          }
        : {
            ...search,
            tripType: 'roundtrip',
            from,
            to,
            departDate: input.departDate,
            returnDate: input.returnDate,
            passengers: emptyPassengers(search),
            flexibleDates: false,
            legs: search.legs,
          }

    selectOutbound(null)
    selectInbound(null)
    replaceSearch(next)
    navigate('/flights')
  }
}
