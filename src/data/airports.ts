import type { Airport } from '../types/flight'

export const airports: Airport[] = [
  { code: 'LOS', city: 'Lagos', name: 'Murtala Muhammed International', country: 'Nigeria', lat: 6.5774, lng: 3.3212 },
  { code: 'ABV', city: 'Abuja', name: 'Nnamdi Azikiwe International', country: 'Nigeria', lat: 9.0068, lng: 7.2632 },
  { code: 'PHC', city: 'Port Harcourt', name: 'Port Harcourt International', country: 'Nigeria', lat: 5.0155, lng: 6.9496 },
  { code: 'KAN', city: 'Kano', name: 'Mallam Aminu Kano International', country: 'Nigeria', lat: 12.0476, lng: 8.5246 },
  { code: 'ENU', city: 'Enugu', name: 'Akanu Ibiam International', country: 'Nigeria', lat: 6.4743, lng: 7.562 },
  { code: 'ACC', city: 'Accra', name: 'Kotoka International', country: 'Ghana', lat: 5.6052, lng: -0.1668 },
  { code: 'ABJ', city: 'Abidjan', name: 'Félix-Houphouët-Boigny', country: "Côte d'Ivoire", lat: 5.2614, lng: -3.9263 },
  { code: 'DSS', city: 'Dakar', name: 'Blaise Diagne International', country: 'Senegal', lat: 14.67, lng: -17.0733 },
  { code: 'NBO', city: 'Nairobi', name: 'Jomo Kenyatta International', country: 'Kenya', lat: -1.3192, lng: 36.9278 },
  { code: 'ADD', city: 'Addis Ababa', name: 'Bole International', country: 'Ethiopia', lat: 8.9779, lng: 38.7993 },
  { code: 'JNB', city: 'Johannesburg', name: 'O. R. Tambo International', country: 'South Africa', lat: -26.1392, lng: 28.246 },
  { code: 'CAI', city: 'Cairo', name: 'Cairo International', country: 'Egypt', lat: 30.1219, lng: 31.4056 },
  { code: 'CMN', city: 'Casablanca', name: 'Mohammed V International', country: 'Morocco', lat: 33.3675, lng: -7.59 },
  { code: 'LHR', city: 'London', name: 'Heathrow', country: 'United Kingdom', lat: 51.47, lng: -0.4543 },
  { code: 'LGW', city: 'London', name: 'Gatwick', country: 'United Kingdom', lat: 51.1537, lng: -0.1821 },
  { code: 'CDG', city: 'Paris', name: 'Charles de Gaulle', country: 'France', lat: 49.0097, lng: 2.5479 },
  { code: 'AMS', city: 'Amsterdam', name: 'Schiphol', country: 'Netherlands', lat: 52.3105, lng: 4.7683 },
  { code: 'FRA', city: 'Frankfurt', name: 'Frankfurt Airport', country: 'Germany', lat: 50.0379, lng: 8.5622 },
  { code: 'IST', city: 'Istanbul', name: 'Istanbul Airport', country: 'Türkiye', lat: 41.2753, lng: 28.7519 },
  { code: 'DXB', city: 'Dubai', name: 'Dubai International', country: 'United Arab Emirates', lat: 25.2532, lng: 55.3657 },
  { code: 'DOH', city: 'Doha', name: 'Hamad International', country: 'Qatar', lat: 25.2731, lng: 51.608 },
  { code: 'JFK', city: 'New York', name: 'John F. Kennedy International', country: 'United States', lat: 40.6413, lng: -73.7781 },
  { code: 'IAD', city: 'Washington', name: 'Dulles International', country: 'United States', lat: 38.9531, lng: -77.4565 },
  { code: 'YYZ', city: 'Toronto', name: 'Toronto Pearson', country: 'Canada', lat: 43.6777, lng: -79.6248 },
  { code: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj', country: 'India', lat: 19.0896, lng: 72.8656 },
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi International', country: 'India', lat: 28.5562, lng: 77.1 },
  { code: 'IAH', city: 'Houston', name: 'George Bush Intercontinental', country: 'United States', lat: 29.9902, lng: -95.3368 },
  { code: 'JED', city: 'Jeddah', name: 'King Abdulaziz International', country: 'Saudi Arabia', lat: 21.6796, lng: 39.1565 },
  { code: 'KGL', city: 'Kigali', name: 'Kigali International', country: 'Rwanda', lat: -1.9686, lng: 30.1395 },
]

export function airportByCode(code: string) {
  return airports.find((airport) => airport.code === code)
}

export function searchAirports(query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return airports
  return airports.filter((airport) =>
    [airport.code, airport.city, airport.name, airport.country]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
}
