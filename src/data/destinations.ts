import { airportByCode } from './airports'

export const featuredDestinations = [
  {
    code: 'LHR',
    image: '/images/destinations/london.jpg',
    fromPrice: 890000,
    region: 'Europe',
  },
  {
    code: 'DXB',
    image: '/images/destinations/dubai.jpg',
    fromPrice: 620000,
    region: 'Middle East',
  },
  {
    code: 'ACC',
    image: '/images/destinations/accra.jpg',
    fromPrice: 185000,
    region: 'West Africa',
  },
  {
    code: 'JFK',
    image: '/images/destinations/newyork.jpg',
    fromPrice: 1450000,
    region: 'North America',
  },
  {
    code: 'IST',
    image: '/images/destinations/istanbul.jpg',
    fromPrice: 710000,
    region: 'Europe / Asia',
  },
  {
    code: 'JNB',
    image: '/images/destinations/johannesburg.jpg',
    fromPrice: 540000,
    region: 'Southern Africa',
  },
  {
    code: 'DOH',
    image: '/images/destinations/doha.jpg',
    fromPrice: 680000,
    region: 'Middle East',
  },
].map((item) => ({
  ...item,
  airport: airportByCode(item.code)!,
}))

export const cheapRoutes = [
  { from: 'LOS', to: 'ACC', label: 'Lagos to Accra' },
  { from: 'LOS', to: 'LHR', label: 'Lagos to London' },
  { from: 'ABV', to: 'DXB', label: 'Abuja to Dubai' },
  { from: 'LOS', to: 'JFK', label: 'Lagos to New York' },
  { from: 'LOS', to: 'JNB', label: 'Lagos to Johannesburg' },
  { from: 'LOS', to: 'DOH', label: 'Lagos to Doha' },
]
