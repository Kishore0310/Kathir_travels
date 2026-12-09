'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowRight, Phone } from 'lucide-react'
import { api } from '@/lib/api'
import { SEDAN_PER_KM, standardTripsCatalog, vehicles } from '@/lib/mock-service'

export function FareEstimator() {
  const [vehicle, setVehicle] = useState(vehicles[0])
  const [selectedSlug, setSelectedSlug] = useState('')
  const [pickup, setPickup] = useState('')
  const [drop, setDrop] = useState('')
  const [error, setError] = useState('')

  const tripsQuery = useQuery({
    queryKey: ['fares', 'standard-trips'],
    queryFn: api.standardTrips,
    initialData: standardTripsCatalog,
    staleTime: 60_000,
  })
  const trips = tripsQuery.data ?? standardTripsCatalog

  const estimate = useMutation({
    mutationFn: () =>
      api.fare(vehicle, {
        pickup: pickup.trim(),
        drop: drop.trim(),
        type: selectedSlug === 'airport-drop' || selectedSlug === 'airport-pickup' ? 'Airport' : 'One way',
        standardTripSlug: selectedSlug || undefined,
      }),
  })

  const selectStandardTrip = (slug: string) => {
    setSelectedSlug(slug)
    setError('')
    estimate.reset()
    const trip = trips.find((t) => t.slug === slug)
    if (trip) {
      setPickup(trip.pickup)
      setDrop(trip.drop)
    }
  }

  const submit = () => {
    if (vehicle.id !== 'sedan') {
      setError('SUV pricing is available on request. Please call +91 93448 44496.')
      return
    }
    if (pickup.trim().length < 2 || drop.trim().length < 2) {
      setError('Add both pickup and drop locations to update your estimate.')
      return
    }
    setError('')
    estimate.mutate()
  }

  const isSuv = vehicle.id !== 'sedan'
  const matchedStandard = selectedSlug ? trips.find((t) => t.slug === selectedSlug) : undefined
  const total = estimate.data?.total ?? matchedStandard?.sedanFare

  return (
    <div className="book-layout">
      <div className="form-card card">
        <h2>Plan your estimate</h2>
        <p>
          Pick a standard Sedan trip for its fixed fare, or enter any custom route for our flat{' '}
          <b>₹{SEDAN_PER_KM}/km</b> Sedan rate.
        </p>

        <label style={{ display: 'block', marginTop: 18 }}>
          <span className="field-label">Standard trip package (optional)</span>
          <select
            className="field"
            value={selectedSlug}
            onChange={(e) => selectStandardTrip(e.target.value)}
          >
            <option value="">Custom route (₹{SEDAN_PER_KM}/km for Sedan)</option>
            {trips.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name} — ₹{t.sedanFare.toLocaleString('en-IN')} (Sedan)
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: 'block', marginTop: 16 }}>
          <span className="field-label">Pickup location</span>
          <input
            className="field"
            placeholder="City, airport or address"
            value={pickup}
            onChange={(e) => {
              setPickup(e.target.value)
              if (selectedSlug) setSelectedSlug('')
            }}
          />
        </label>
        <label style={{ display: 'block', marginTop: 16 }}>
          <span className="field-label">Drop location</span>
          <input
            className="field"
            placeholder="Where to?"
            value={drop}
            onChange={(e) => {
              setDrop(e.target.value)
              if (selectedSlug) setSelectedSlug('')
            }}
          />
        </label>
        <label style={{ display: 'block', marginTop: 16 }}>
          <span className="field-label">Vehicle category</span>
          <select
            className="field"
            value={vehicle.id}
            onChange={(e) => {
              setVehicle(vehicles.find((v) => v.id === e.target.value)!)
              setError('')
              estimate.reset()
            }}
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} · {v.seats} seats {v.id === 'suv' ? '(Price on request)' : '(₹12/km / packages)'}
              </option>
            ))}
          </select>
        </label>

        {error && <p className="error">{error}</p>}
        {estimate.isError && (
          <p className="error">
            {estimate.error instanceof Error ? estimate.error.message : 'Couldn’t update the estimate. Please try again.'}
          </p>
        )}

        {!isSuv && (
          <button className="btn" style={{ marginTop: 20 }} disabled={estimate.isPending} onClick={submit}>
            {estimate.isPending ? 'Calculating…' : 'Calculate Sedan fare'} <ArrowRight size={15} />
          </button>
        )}
      </div>

      <aside className="fare-card card">
        <span className="eyebrow">{isSuv ? 'SUV quotation' : 'Sedan fare'}</span>
        {isSuv ? (
          <>
            <h2 style={{ fontSize: 28, margin: '10px 0 12px' }}>Price on request</h2>
            <p className="fare-note" style={{ marginTop: 0 }}>
              SUV fares are quoted directly by our dispatch desk based on your route and group size. No fixed online
              price is listed for SUVs.
            </p>
            <Link href="/contact" className="btn" style={{ width: '100%' }}>
              <Phone size={15} /> Call +91 93448 44496 for SUV quote
            </Link>
          </>
        ) : (
          <>
            <h2 style={{ fontSize: 36, margin: '8px 0 18px' }}>
              {total !== undefined ? `₹${total.toLocaleString('en-IN')}` : `₹${SEDAN_PER_KM} / km`}
            </h2>
            {estimate.data?.isStandardTrip || matchedStandard ? (
              <>
                <div className="fare-line">
                  <span>Package</span>
                  <span>{estimate.data?.standardTripName ?? matchedStandard?.name}</span>
                </div>
                <div className="fare-line">
                  <span>Fixed Sedan fare</span>
                  <span>₹{Number(total).toLocaleString('en-IN')}</span>
                </div>
              </>
            ) : estimate.data ? (
              <>
                <div className="fare-line">
                  <span>Estimated distance</span>
                  <span>{estimate.data.distanceKm ?? 0} km</span>
                </div>
                <div className="fare-line">
                  <span>Rate per km (Sedan)</span>
                  <span>₹{estimate.data.perKmRate ?? SEDAN_PER_KM} / km</span>
                </div>
                <div className="fare-line">
                  <span>Distance charge</span>
                  <span>₹{estimate.data.distance.toLocaleString('en-IN')}</span>
                </div>
              </>
            ) : (
              <div className="fare-line">
                <span>Custom Sedan rate</span>
                <span>₹{SEDAN_PER_KM} per km</span>
              </div>
            )}
            <p className="fare-note">
              {pickup && drop
                ? `Sedan fare for ${pickup} to ${drop}.`
                : 'Select a standard trip or enter pickup and drop locations to calculate your Sedan fare.'}
            </p>
            <Link
              href={selectedSlug ? `/book?trip=${encodeURIComponent(selectedSlug)}` : '/book'}
              className="btn"
              style={{ width: '100%' }}
            >
              Book Sedan ride <ArrowRight size={15} />
            </Link>
          </>
        )}
      </aside>
    </div>
  )
}
