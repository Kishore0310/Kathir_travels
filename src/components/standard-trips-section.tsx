'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, MapPin } from 'lucide-react'
import { api } from '@/lib/api'
import { standardTripsCatalog } from '@/lib/mock-service'

export function StandardTripsSection() {
  const tripsQuery = useQuery({
    queryKey: ['fares', 'standard-trips'],
    queryFn: api.standardTrips,
    initialData: standardTripsCatalog,
    staleTime: 60_000,
  })

  const trips = tripsQuery.data ?? standardTripsCatalog

  return (
    <section className="section" style={{ paddingTop: 28 }}>
      <div className="container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Standard & popular packages · Sedan</span>
            <h2>Fixed fares for our most requested trips.</h2>
          </div>
          <p>Clear one-tap Sedan pricing on popular destinations. Other custom routes are billed at ₹12/km.</p>
        </div>

        <div className="standard-trips-grid">
          {trips.map((trip) => (
            <article className="card standard-trip-card" key={trip.slug}>
              <div>
                <div className="standard-trip-top">
                  <h3>{trip.name}</h3>
                  <span className="standard-trip-badge">Sedan</span>
                </div>
                <p className="standard-trip-route">
                  <MapPin size={11} style={{ display: 'inline', marginRight: 4, color: '#a16207' }} />
                  {trip.pickup} → {trip.drop}
                </p>
              </div>
              <div className="standard-trip-foot">
                <div className="standard-trip-price">
                  ₹{trip.sedanFare.toLocaleString('en-IN')}
                  <small>Fixed Sedan fare</small>
                </div>
                <Link
                  href={`/book?trip=${encodeURIComponent(trip.slug)}`}
                  className="btn"
                  style={{ padding: '9px 14px', fontSize: 12 }}
                >
                  Book <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="per-km-banner">
          <div>
            <h3>Travelling somewhere else? Flat ₹12 / km for Sedan.</h3>
            <p>
              For any destination outside the standard packages above, Sedan rides are billed cleanly at{' '}
              <b>₹12 per km</b>. Need an SUV? Contact us for a custom SUV quote.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/fare-estimate" className="btn btn-light">
              Calculate custom fare
            </Link>
            <Link href="/book" className="btn">
              Book custom route <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
