import type { Booking, StandardTrip, Vehicle } from './types'

export const SEDAN_PER_KM = 12

export const vehicles: Vehicle[] = [
  {
    id: 'sedan',
    name: 'Sedan',
    detail: 'Comfortable AC rides · ₹12/km for custom trips',
    seats: 4,
    bags: 2,
    ac: true,
    fare: 1499,
    perKm: SEDAN_PER_KM,
    duration: 'Standard from ₹1,499 · ₹12/km other routes',
    image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&q=85',
    tag: 'Most popular',
  },
  {
    id: 'suv',
    name: 'SUV',
    detail: 'Spacious family & hill-station travel · Price on request',
    seats: 6,
    bags: 4,
    ac: true,
    duration: 'Custom SUV quote on request',
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&q=85',
  },
]

export const standardTripsCatalog: StandardTrip[] = [
  { id: 'aliyar', slug: 'aliyar', name: 'Aliyar', pickup: 'Pollachi / Coimbatore', drop: 'Aliyar Dam', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 1499 },
  { id: 'monkey-falls', slug: 'monkey-falls', name: 'Monkey Falls', pickup: 'Pollachi / Coimbatore', drop: 'Monkey Falls', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 1599 },
  { id: 'masaniamman-temple', slug: 'masaniamman-temple', name: 'Masaniamman Temple', pickup: 'Pollachi / Coimbatore', drop: 'Masaniamman Temple, Anaimalai', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 1499 },
  { id: 'topslip', slug: 'topslip', name: 'Topslip', pickup: 'Pollachi / Coimbatore', drop: 'Topslip', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 1699 },
  { id: 'valparai', slug: 'valparai', name: 'Valparai', pickup: 'Pollachi / Coimbatore', drop: 'Valparai', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 3499 },
  { id: 'udumalapetai', slug: 'udumalapetai', name: 'Udumalapetai', pickup: 'Pollachi / Coimbatore', drop: 'Udumalapetai', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 1599 },
  { id: 'thirumoorthy-dam', slug: 'thirumoorthy-dam', name: 'Thirumoorthy Dam', pickup: 'Pollachi / Coimbatore', drop: 'Thirumoorthy Dam', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 2499 },
  { id: 'munnar', slug: 'munnar', name: 'Munnar', pickup: 'Pollachi / Coimbatore', drop: 'Munnar', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 4299 },
  { id: 'palani', slug: 'palani', name: 'Palani', pickup: 'Pollachi / Coimbatore', drop: 'Palani', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 2899 },
  { id: 'kodaikanal', slug: 'kodaikanal', name: 'Kodaikanal', pickup: 'Pollachi / Coimbatore', drop: 'Kodaikanal', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 4799 },
  { id: 'tiruppur', slug: 'tiruppur', name: 'Tiruppur', pickup: 'Pollachi / Coimbatore', drop: 'Tiruppur', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 2599 },
  { id: 'erode', slug: 'erode', name: 'Erode', pickup: 'Pollachi / Coimbatore', drop: 'Erode', bookingType: 'OUTSTATION_ONE_WAY', category: 'SEDAN', sedanFare: 4399 },
  { id: 'airport-drop', slug: 'airport-drop', name: 'Airport Drop', pickup: 'Pollachi / City Pickup', drop: 'Coimbatore Airport (Drop)', bookingType: 'AIRPORT', category: 'SEDAN', sedanFare: 1699 },
  { id: 'airport-pickup', slug: 'airport-pickup', name: 'Airport Pickup', pickup: 'Coimbatore Airport (Pickup)', drop: 'Pollachi / City Drop', bookingType: 'AIRPORT', category: 'SEDAN', sedanFare: 1799 },
]

export async function estimateFare(vehicle: Vehicle, route?: { standardTripSlug?: string }) {
  await new Promise((r) => setTimeout(r, 200))
  if (vehicle.id !== 'sedan') {
    throw new Error('SUV pricing is provided on request. Please call +91 93448 44496.')
  }
  const matched = route?.standardTripSlug
    ? standardTripsCatalog.find((t) => t.slug === route.standardTripSlug)
    : undefined
  const total = matched ? matched.sedanFare : 1499
  return {
    base: matched ? total : 0,
    distance: matched ? 0 : total,
    time: 0,
    allowance: 0,
    toll: 0,
    taxes: 0,
    total,
    isStandardTrip: Boolean(matched),
    standardTripName: matched?.name,
    perKmRate: SEDAN_PER_KM,
  }
}

export async function requestOtp(phone: string) {
  await new Promise((r) => setTimeout(r, 300))
  return { challengeId: `otp_${Date.now()}`, destination: `••••••${phone.slice(-4)}`, mockCode: '123456' }
}

export async function createBooking(input: Omit<Booking, 'reference' | 'status'>): Promise<Booking> {
  await new Promise((r) => setTimeout(r, 300))
  const booking = {
    ...input,
    reference: `KT${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    status: 'Confirmed',
  }
  if (typeof window !== 'undefined') localStorage.setItem(`booking:${booking.reference}`, JSON.stringify(booking))
  return booking
}

export async function getBooking(reference: string, phone: string): Promise<Booking | null> {
  await new Promise((r) => setTimeout(r, 300))
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(`booking:${reference.toUpperCase()}`)
  if (!raw) return null
  const booking = JSON.parse(raw) as Booking
  return booking.phone === phone ? booking : null
}
