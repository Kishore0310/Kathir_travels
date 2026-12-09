'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Check, Headphones } from 'lucide-react'
import { api } from '@/lib/api'
import type { Booking } from '@/lib/types'

export function Confirmation() {
  const ref = useSearchParams().get('ref')
  const [booking, setBooking] = useState<Booking | null>(null)

  useEffect(() => {
    if (!ref) return
    const raw = sessionStorage.getItem(`confirmed:${ref}`) ?? localStorage.getItem(`booking:${ref}`)
    if (raw) {
      setBooking(JSON.parse(raw))
      return
    }
    void api.profileBooking(ref).then((found) => {
      if (found) setBooking(found)
    })
  }, [ref])

  return (
    <div style={{ maxWidth: 700, margin: 'auto', textAlign: 'center' }}>
      <div className="success-icon">
        <Check size={29} />
      </div>
      <span className="eyebrow">You’re all set</span>
      <h1 style={{ fontSize: 38, margin: '12px 0' }}>Your ride is confirmed.</h1>
      <p style={{ color: 'var(--muted)', fontSize: 14 }}>We’re looking forward to having you on board.</p>
      {booking ? (
        <div className="booking-summary card">
          <div className="summary-line">
            <span>Booking reference</span>
            <b>{booking.reference}</b>
          </div>
          <div className="summary-line">
            <span>Status</span>
            <span className="status-pill">{booking.status}</span>
          </div>
          <div className="summary-line">
            <span>Pickup</span>
            <b>{booking.pickup}</b>
          </div>
          <div className="summary-line">
            <span>Destination</span>
            <b>{booking.drop}</b>
          </div>
          <div className="summary-line">
            <span>Trip</span>
            <b>
              {booking.type} · {booking.date} at {booking.time}
            </b>
          </div>
          <div className="summary-line">
            <span>Vehicle</span>
            <b>
              {booking.vehicle.name} · {booking.vehicle.seats} seats
            </b>
          </div>
          <div className="summary-line">
            <span>Estimated fare</span>
            <b>₹{booking.fare.toLocaleString('en-IN')}</b>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 22, margin: '24px 0' }}>
          Booking reference: <b>{ref || 'Unavailable'}</b>
          <br />
          <small style={{ color: 'var(--muted)' }}>
            Your booking is saved in the database. Sign in to your{' '}
            <Link href="/profile" style={{ color: 'var(--green)', fontWeight: 700 }}>
              profile
            </Link>{' '}
            or track it anytime with your reference and phone number.
          </small>
        </div>
      )}
      <p style={{ fontSize: 12, color: 'var(--muted)' }}>
        <Headphones size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> Need a hand? Call{' '}
        <Link href="/contact" style={{ color: 'var(--green)', fontWeight: 700 }}>
          +91 93448 44496
        </Link>
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 24, flexWrap: 'wrap' }}>
        <Link className="btn" href={ref ? `/track?ref=${encodeURIComponent(ref)}` : '/track'}>
          Track booking
        </Link>
        <Link className="btn btn-light" href="/profile">
          My bookings
        </Link>
      </div>
    </div>
  )
}
