'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { SEDAN_PER_KM, standardTripsCatalog, vehicles } from '@/lib/mock-service'
import type { TripType, Vehicle } from '@/lib/types'
import { ArrowRight, Check, Clock3, MapPin, Phone, UserRound } from 'lucide-react'

const schema = z.object({
  pickup: z.string().min(2, 'Add your pickup location.'),
  drop: z.string().min(2, 'Add your destination.'),
  date: z.string().min(1, 'Choose a pickup date.'),
  time: z.string().min(1, 'Choose a pickup time.'),
  returnDate: z.string().optional(),
  hours: z.coerce.number().min(1).max(24).optional(),
  passengers: z.coerce.number().min(1).max(8),
  luggage: z.enum(['Light', 'Standard', 'Extra']),
  name: z.string().min(2, 'Enter your name.'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10 digit mobile number.'),
})
type FormData = z.infer<typeof schema>

const tripTypes: TripType[] = ['Local', 'One way', 'Round trip', 'Airport', 'Hourly']
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`

function toFrontendTripType(bookingType: string): TripType {
  const map: Record<string, TripType> = {
    LOCAL: 'Local',
    OUTSTATION_ONE_WAY: 'One way',
    OUTSTATION_ROUND_TRIP: 'Round trip',
    AIRPORT: 'Airport',
    HOURLY: 'Hourly',
  }
  return map[bookingType] ?? 'One way'
}

export function BookingForm() {
  const router = useRouter()
  const [trip, setTrip] = useState<TripType>('One way')
  const [vehicleId, setVehicleId] = useState('sedan')
  const [selectedSlug, setSelectedSlug] = useState('')
  const [stage, setStage] = useState<'details' | 'otp'>('details')
  const [otp, setOtp] = useState('')
  const [challenge, setChallenge] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [formData, setFormData] = useState<FormData | null>(null)
  const [otpError, setOtpError] = useState('')
  const verificationToken = useRef<string | undefined>(undefined)

  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0]
  const isSuv = vehicle.id !== 'sedan'

  const tripsQuery = useQuery({
    queryKey: ['fares', 'standard-trips'],
    queryFn: api.standardTrips,
    initialData: standardTripsCatalog,
    staleTime: 60_000,
  })
  const trips = tripsQuery.data ?? standardTripsCatalog
  const selectedStandardTrip = selectedSlug ? trips.find((t) => t.slug === selectedSlug) : undefined

  const profile = useQuery({
    queryKey: ['customer', 'profile'],
    queryFn: api.profile,
    retry: false,
    staleTime: 60_000,
  })

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { passengers: 1, luggage: 'Standard', hours: 3 },
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const q = new URLSearchParams(window.location.search)
    const slug = q.get('trip')
    if (slug) {
      const matched = trips.find((t) => t.slug === slug)
      if (matched) {
        setSelectedSlug(matched.slug)
        setVehicleId('sedan')
        setTrip(toFrontendTripType(matched.bookingType))
        setValue('pickup', matched.pickup)
        setValue('drop', matched.drop)
      }
    }
    const p = q.get('pickup')
    const d = q.get('drop')
    const dt = q.get('date')
    const tm = q.get('time')
    if (p && !getValues('pickup')) setValue('pickup', p)
    if (d && !getValues('drop')) setValue('drop', d)
    if (dt && !getValues('date')) setValue('date', dt)
    if (tm && !getValues('time')) setValue('time', tm)
  }, [getValues, setValue, trips])

  useEffect(() => {
    if (!profile.data) return
    if (!getValues('name')) setValue('name', profile.data.displayName)
    const digits = profile.data.phone.replace(/\D/g, '').slice(-10)
    if (!getValues('phone') && digits.length === 10) setValue('phone', digits)
    if (!getValues('pickup') && profile.data.savedPickupAddress && !selectedSlug) {
      setValue('pickup', profile.data.savedPickupAddress)
    }
  }, [profile.data, getValues, setValue, selectedSlug])

  const fare = useMutation({
    mutationFn: (args: {
      vehicle: Vehicle
      route: { pickup: string; drop: string; type: string; hours?: number; standardTripSlug?: string }
    }) => api.fare(args.vehicle, args.route),
  })
  const otpMutation = useMutation({
    mutationFn: (phone: string) => api.otp(phone),
    onSuccess: (r) => {
      setChallenge(r.challengeId)
      setDevOtp(r.devCode ?? '')
      setStage('otp')
    },
  })
  const bookingMutation = useMutation({
    mutationFn: (data: Parameters<typeof api.createBooking>[0]) =>
      api.createBooking(data, verificationToken.current, Boolean(profile.data)),
    onSuccess: (b) => {
      sessionStorage.setItem(`confirmed:${b.reference}`, JSON.stringify(b))
      router.push(`/confirmation?ref=${b.reference}`)
    },
  })

  const applyStandardTrip = (slug: string) => {
    setSelectedSlug(slug)
    fare.reset()
    if (!slug) return
    const matched = trips.find((t) => t.slug === slug)
    if (!matched) return
    setVehicleId('sedan')
    setTrip(toFrontendTripType(matched.bookingType))
    setValue('pickup', matched.pickup)
    setValue('drop', matched.drop)
  }

  const onSubmit = async (data: FormData) => {
    if (isSuv) return
    if (
      trip === 'Round trip' &&
      (!data.returnDate || new Date(`${data.returnDate}T${data.time}`) <= new Date(`${data.date}T${data.time}`))
    ) {
      setError('returnDate', { message: 'Choose a return date after pickup.' })
      return
    }
    if (new Date(`${data.date}T${data.time}`) <= new Date()) {
      setError('date', { message: 'Choose a pickup time in the future.' })
      return
    }
    setFormData(data)
    try {
      const quote = await fare.mutateAsync({
        vehicle,
        route: {
          pickup: data.pickup,
          drop: data.drop,
          type: trip,
          hours: trip === 'Hourly' ? data.hours : undefined,
          standardTripSlug: selectedSlug || undefined,
        },
      })
      if (profile.data) {
        await bookingMutation.mutateAsync({
          pickup: data.pickup,
          drop: data.drop,
          date: data.date,
          time: data.time,
          returnDate: data.returnDate,
          type: trip,
          passenger: `${data.name} · ${data.phone}`,
          phone: data.phone,
          passengerCount: data.passengers,
          luggage: data.luggage,
          hours: trip === 'Hourly' ? data.hours : undefined,
          quoteId: quote.quoteId,
          vehicle,
          fare: quote.total,
        })
        return
      }
      otpMutation.mutate(data.phone)
    } catch {}
  }

  const verify = async () => {
    if (otp.length !== 6 || !formData) return
    setOtpError('')
    try {
      const result = await api.verifyOtp(challenge, otp)
      if (!result.verified) {
        setOtpError('That code is incorrect. Please try again.')
        return
      }
      verificationToken.current = result.verificationToken
      bookingMutation.mutate({
        pickup: formData.pickup,
        drop: formData.drop,
        date: formData.date,
        time: formData.time,
        returnDate: formData.returnDate,
        type: trip,
        passenger: `${formData.name} · ${formData.phone}`,
        phone: formData.phone,
        passengerCount: formData.passengers,
        luggage: formData.luggage,
        hours: trip === 'Hourly' ? formData.hours : undefined,
        quoteId: fare.data?.quoteId,
        vehicle,
        fare: fare.data?.total ?? selectedStandardTrip?.sedanFare ?? 0,
      })
    } catch {
      setOtpError('Could not verify your number. Please try again.')
    }
  }

  if (stage === 'otp') {
    return (
      <div className="otp-wrap card">
        <div className="success-icon">
          <Check size={27} />
        </div>
        <span className="eyebrow">One quick check</span>
        <h1>Verify your number.</h1>
        <p>
          Enter the 6 digit code we sent to <b>••••••{formData?.phone.slice(-4)}</b>.
          <br />
          {devOtp ? (
            <>
              Development OTP: <b>{devOtp}</b>
            </>
          ) : (
            !process.env.NEXT_PUBLIC_API_BASE_URL && (
              <>
                For this preview, use <b>123456</b>.
              </>
            )
          )}
        </p>
        <label className="field-label" htmlFor="otp">
          One-time password
        </label>
        <input
          id="otp"
          className="field otp-input"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
        />
        {(otpError || bookingMutation.isError) && (
          <p className="error">{otpError || 'Could not confirm the booking. Please try again.'}</p>
        )}
        <button
          className="btn"
          style={{ width: '100%', marginTop: 16 }}
          disabled={otp.length !== 6 || bookingMutation.isPending}
          onClick={verify}
        >
          {bookingMutation.isPending ? 'Confirming…' : 'Confirm booking'} <ArrowRight size={15} />
        </button>
        <button
          className="subtle-link"
          style={{ border: 0, background: 'none', margin: '16px auto' }}
          onClick={() => {
            setStage('details')
            setOtp('')
          }}
        >
          Back to booking
        </button>
      </div>
    )
  }

  const displayedTotal = fare.data?.total ?? selectedStandardTrip?.sedanFare

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="book-layout">
      <div>
        <div className="form-card card">
          <h2>Where are we taking you?</h2>
          <p>Choose a standard Sedan package or enter any custom route (₹{SEDAN_PER_KM}/km for Sedan).</p>

          <label style={{ display: 'block', marginBottom: 16 }}>
            <span className="field-label">Quick select a standard trip (Sedan)</span>
            <select
              className="field"
              value={selectedSlug}
              onChange={(e) => applyStandardTrip(e.target.value)}
            >
              <option value="">Custom trip — ₹{SEDAN_PER_KM}/km (Sedan)</option>
              {trips.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name} — ₹{t.sedanFare.toLocaleString('en-IN')}
                </option>
              ))}
            </select>
          </label>

          <span className="field-label">Trip type</span>
          <div className="type-pills">
            {tripTypes.map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setTrip(t)}
                className={`type-pill ${trip === t ? 'active' : ''}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="form-grid">
            <label>
              <span className="field-label">Pickup location</span>
              <input
                className="field"
                placeholder="City, airport or address"
                {...register('pickup')}
                onChange={(e) => {
                  setValue('pickup', e.target.value)
                  if (selectedSlug) setSelectedSlug('')
                }}
              />
              {errors.pickup && <small className="error">{errors.pickup.message}</small>}
            </label>
            <label>
              <span className="field-label">Drop location</span>
              <input
                className="field"
                placeholder="Where to?"
                {...register('drop')}
                onChange={(e) => {
                  setValue('drop', e.target.value)
                  if (selectedSlug) setSelectedSlug('')
                }}
              />
              {errors.drop && <small className="error">{errors.drop.message}</small>}
            </label>
            <label>
              <span className="field-label">Pickup date</span>
              <input className="field" type="date" {...register('date')} />
              {errors.date && <small className="error">{errors.date.message}</small>}
            </label>
            <label>
              <span className="field-label">Pickup time</span>
              <input className="field" type="time" {...register('time')} />
              {errors.time && <small className="error">{errors.time.message}</small>}
            </label>
            {trip === 'Round trip' && (
              <label className="full">
                <span className="field-label">Return date</span>
                <input className="field" type="date" {...register('returnDate')} />
                {errors.returnDate && <small className="error">{errors.returnDate.message}</small>}
              </label>
            )}
            {trip === 'Hourly' && (
              <label>
                <span className="field-label">Rental duration</span>
                <select className="field" {...register('hours', { valueAsNumber: true })}>
                  {Array.from({ length: 24 }, (_, i) => i + 1).map((x) => (
                    <option key={x} value={x}>
                      {x} hour{x === 1 ? '' : 's'}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              <span className="field-label">Passengers</span>
              <select className="field" {...register('passengers', { valueAsNumber: true })}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((x) => (
                  <option key={x} value={x}>
                    {x} passenger{x === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="field-label">Luggage</span>
              <select className="field" {...register('luggage')}>
                <option>Light</option>
                <option>Standard</option>
                <option>Extra</option>
              </select>
            </label>
          </div>
        </div>

        <div className="form-card card" style={{ marginTop: 18 }}>
          <h2>Choose your ride.</h2>
          <p>We offer clean, air-conditioned Sedan and SUV vehicles.</p>
          {vehicles.map((v) => (
            <button
              type="button"
              key={v.id}
              role="radio"
              aria-checked={v.id === vehicleId}
              onClick={() => {
                setVehicleId(v.id)
                fare.reset()
              }}
              className={`vehicle-option ${v.id === vehicleId ? 'selected' : ''}`}
            >
              <Image src={v.image} alt="" width={220} height={150} />
              <span className="vehicle-option-info">
                <b>
                  {v.name}{' '}
                  {v.tag && (
                    <span className="status-pill" style={{ fontSize: 9, marginLeft: 5 }}>
                      {v.tag}
                    </span>
                  )}
                </b>
                <span>
                  {v.seats} seats · {v.bags} bags · AC
                </span>
                <span>
                  <Clock3 size={11} style={{ display: 'inline', verticalAlign: 'middle' }} /> {v.duration}
                </span>
              </span>
              <span className="vehicle-price">
                {v.id === 'sedan'
                  ? selectedStandardTrip
                    ? money(selectedStandardTrip.sedanFare)
                    : `₹${SEDAN_PER_KM}/km`
                  : 'Price on request'}
              </span>
            </button>
          ))}
        </div>

        <div className="form-card card" style={{ marginTop: 18 }}>
          <h2>Your details.</h2>
          <p>
            {profile.data ? (
              <>
                Booking with your signed-in account <b>{profile.data.displayName}</b> — no OTP wait needed.
              </>
            ) : (
              <>
                Have an account?{' '}
                <Link href="/login" style={{ color: 'var(--green)', fontWeight: 700 }}>
                  Sign in
                </Link>{' '}
                to auto-fill details and skip OTP.
              </>
            )}
          </p>
          <div className="form-grid">
            <label>
              <span className="field-label">Full name</span>
              <input className="field" placeholder="Your name" {...register('name')} />
              {errors.name && <small className="error">{errors.name.message}</small>}
            </label>
            <label>
              <span className="field-label">Mobile number</span>
              <input className="field" type="tel" placeholder="10 digit number" maxLength={10} {...register('phone')} />
              {errors.phone && <small className="error">{errors.phone.message}</small>}
            </label>
          </div>
        </div>
      </div>

      <aside className="fare-card card">
        <h3>{isSuv ? 'SUV enquiry' : 'Your fare summary'}</h3>
        {isSuv ? (
          <>
            <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 8 }}>
              SUV pricing is shared directly on request (no fixed online fare).
            </p>
            <div className="fare-note">
              Please call our 24/7 desk at <b>+91 93448 44496</b> for an SUV quote, or select <b>Sedan</b> for instant
              online booking.
            </div>
            <Link href="/contact" className="btn" style={{ width: '100%' }}>
              <Phone size={15} /> Contact for SUV quote
            </Link>
          </>
        ) : (
          <>
            <p style={{ color: 'var(--muted)', fontSize: 11, marginTop: 6 }}>
              {selectedStandardTrip
                ? `Sedan · Standard package (${selectedStandardTrip.name})`
                : `Sedan · Custom route (₹${SEDAN_PER_KM}/km)`}
            </p>

            {fare.data?.isStandardTrip || selectedStandardTrip ? (
              <>
                <div className="fare-line">
                  <span>Standard Sedan package</span>
                  <span>{fare.data?.standardTripName ?? selectedStandardTrip?.name}</span>
                </div>
                <div className="fare-line">
                  <span>Package fare</span>
                  <span>{money(displayedTotal!)}</span>
                </div>
              </>
            ) : fare.data ? (
              <>
                <div className="fare-line">
                  <span>Distance</span>
                  <span>{fare.data.distanceKm ?? 0} km</span>
                </div>
                <div className="fare-line">
                  <span>Rate</span>
                  <span>₹{fare.data.perKmRate ?? SEDAN_PER_KM} / km</span>
                </div>
                <div className="fare-line">
                  <span>Distance charge</span>
                  <span>{money(fare.data.distance)}</span>
                </div>
              </>
            ) : (
              <div className="fare-line">
                <span>Custom Sedan rate</span>
                <span>₹{SEDAN_PER_KM} / km</span>
              </div>
            )}

            <div className="fare-total">
              <span>{displayedTotal !== undefined ? 'Total fare' : 'Rate'}</span>
              <span>{displayedTotal !== undefined ? money(displayedTotal) : `₹${SEDAN_PER_KM}/km`}</span>
            </div>

            <div className="fare-note">
              {selectedStandardTrip
                ? `Fixed Sedan package fare for ${selectedStandardTrip.name}.`
                : `Non-standard Sedan trips are calculated at ₹${SEDAN_PER_KM} per km based on your route distance.`}
            </div>

            {(fare.isError || otpMutation.isError || bookingMutation.isError) && (
              <p className="error">
                {fare.isError
                  ? fare.error instanceof Error
                    ? fare.error.message
                    : 'We couldn’t estimate this route. Please try again.'
                  : bookingMutation.isError
                    ? bookingMutation.error instanceof Error
                      ? bookingMutation.error.message
                      : 'Could not confirm the booking.'
                    : 'We couldn’t send a verification code. Please try again.'}
              </p>
            )}

            <button
              className="btn"
              style={{ width: '100%' }}
              disabled={otpMutation.isPending || fare.isPending || bookingMutation.isPending}
            >
              {bookingMutation.isPending
                ? 'Confirming booking…'
                : otpMutation.isPending
                  ? 'Sending code…'
                  : fare.isPending
                    ? 'Calculating fare…'
                    : profile.data
                      ? 'Confirm booking'
                      : 'Continue to verify'}{' '}
              <ArrowRight size={15} />
            </button>
            <p style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', lineHeight: 1.5, marginTop: 12 }}>
              {profile.data ? (
                <>
                  <UserRound size={12} style={{ display: 'inline' }} /> Instant confirmation for signed-in passengers.
                </>
              ) : (
                <>
                  <MapPin size={12} style={{ display: 'inline' }} /> Secure your ride with a one-time mobile
                  verification.
                </>
              )}
            </p>
          </>
        )}
      </aside>
    </form>
  )
}
