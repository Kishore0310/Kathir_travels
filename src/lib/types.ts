export type TripType = 'Local' | 'One way' | 'Round trip' | 'Airport' | 'Hourly'
export type StandardTrip = {
  id: string
  slug: string
  name: string
  pickup: string
  drop: string
  bookingType: string
  category: string
  sedanFare: number
}
export type Vehicle = {
  id: string
  name: string
  detail: string
  seats: number
  bags: number
  ac: boolean
  fare?: number
  perKm?: number
  duration: string
  image: string
  tag?: string
}
export type Booking = {
  reference: string
  status: string
  pickup: string
  drop: string
  date: string
  time: string
  returnDate?: string
  type: TripType
  passenger: string
  phone: string
  passengerCount?: number
  luggage?: string
  hours?: number
  quoteId?: string
  vehicle: Vehicle
  fare: number
  liveToken?: string
  driver?: {
    name: string
    phone: string
    vehicleRegistration: string
    eta?: string
    location?: { lat: number; lng: number }
  }
}
