'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CalendarDays, Check, KeyRound, LogOut, MapPin, ShieldCheck, UserRound } from 'lucide-react'
import { api } from '@/lib/api'
import { subscribeRealtime } from '@/lib/realtime'
import { CustomerAuth } from './customer-auth'

const money = (n: number) => `₹${n.toLocaleString('en-IN')}`
const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))

export function ProfileView() {
  const qc = useQueryClient()
  const profile = useQuery({
    queryKey: ['customer', 'profile'],
    queryFn: api.profile,
    retry: false,
    refetchInterval: 10_000,
  })

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [city, setCity] = useState('')
  const [savedPickupAddress, setSavedPickupAddress] = useState('')
  const [emergencyContact, setEmergencyContact] = useState('')
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwdMsg, setPwdMsg] = useState('')
  const [pwdErr, setPwdErr] = useState('')

  useEffect(() => {
    if (!profile.data) return
    setDisplayName(profile.data.displayName ?? '')
    setEmail(profile.data.email ?? '')
    setCity(profile.data.city ?? '')
    setSavedPickupAddress(profile.data.savedPickupAddress ?? '')
    setEmergencyContact(profile.data.emergencyContact ?? '')
  }, [profile.data])

  useEffect(() => {
    if (!profile.data?.id) return
    return subscribeRealtime('/profile/events', () => {
      void qc.invalidateQueries({ queryKey: ['customer', 'profile'] })
    })
  }, [profile.data?.id, qc])

  const updateMutation = useMutation({
    mutationFn: () =>
      api.updateProfile({
        displayName: displayName.trim(),
        email: email.trim(),
        city: city.trim(),
        savedPickupAddress: savedPickupAddress.trim(),
        emergencyContact: emergencyContact.trim(),
      }),
    onSuccess: (updated) => {
      setProfileErr('')
      setProfileMsg('Profile saved.')
      qc.setQueryData(['customer', 'profile'], (prev: typeof profile.data) =>
        prev ? { ...prev, ...updated } : updated,
      )
    },
    onError: (e) => {
      setProfileMsg('')
      setProfileErr(e instanceof Error ? e.message : 'Could not update profile.')
    },
  })

  const passwordMutation = useMutation({
    mutationFn: () => api.changePassword(currentPassword || undefined, newPassword),
    onSuccess: () => {
      setPwdErr('')
      setPwdMsg('Password updated successfully.')
      setCurrentPassword('')
      setNewPassword('')
      void qc.invalidateQueries({ queryKey: ['customer', 'profile'] })
    },
    onError: (e) => {
      setPwdMsg('')
      setPwdErr(e instanceof Error ? e.message : 'Could not update password.')
    },
  })

  const logoutMutation = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      qc.setQueryData(['customer', 'profile'], null)
      void qc.invalidateQueries({ queryKey: ['customer', 'profile'] })
    },
  })

  if (profile.isLoading) {
    return (
      <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--muted)' }}>
        Loading your profile…
      </div>
    )
  }

  if (profile.isError) {
    return (
      <div className="card" style={{ padding: 36, textAlign: 'center' }}>
        <p className="error">Could not load your profile right now.</p>
        <button className="btn" type="button" onClick={() => profile.refetch()}>
          Try again
        </button>
      </div>
    )
  }

  if (!profile.data) {
    return <CustomerAuth onAuthenticated={() => void profile.refetch()} />
  }

  const user = profile.data
  const bookings = user.bookings ?? []

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div
        className="card"
        style={{
          padding: 24,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'var(--yellow-soft)',
              border: '1px solid var(--yellow-border)',
              color: 'var(--green)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <UserRound size={24} />
          </div>
          <div>
            <span className="eyebrow">{user.role.toLowerCase()} profile</span>
            <h2 style={{ margin: '4px 0 2px', fontSize: 22 }}>{user.displayName}</h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>
              {user.phone}
              {user.email ? ` · ${user.email}` : ''}
              {user.city ? ` · ${user.city}` : ''}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/book" className="btn">
            Book a ride <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            className="type-pill"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, cursor: 'pointer' }}
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
          >
            <LogOut size={14} /> {logoutMutation.isPending ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </div>

      <div className="book-layout">
        <div style={{ display: 'grid', gap: 20 }}>
          <form
            className="form-card card"
            onSubmit={(e) => {
              e.preventDefault()
              setProfileMsg('')
              setProfileErr('')
              updateMutation.mutate()
            }}
          >
            <h2>Personal & pickup preferences</h2>
            <p>Your saved pickup location is automatically filled when booking a ride.</p>
            <div className="form-grid">
              <label>
                <span className="field-label">Full name</span>
                <input
                  className="field"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  minLength={2}
                  required
                />
              </label>
              <label>
                <span className="field-label">Registered mobile</span>
                <input className="field" value={user.phone} disabled style={{ opacity: 0.7 }} />
              </label>
              <label>
                <span className="field-label">Email address</span>
                <input
                  className="field"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                <span className="field-label">Home city</span>
                <input
                  className="field"
                  placeholder="Coimbatore"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </label>
              <label className="full">
                <span className="field-label">Saved pickup address</span>
                <input
                  className="field"
                  placeholder="Default pickup street, landmark or airport terminal"
                  value={savedPickupAddress}
                  onChange={(e) => setSavedPickupAddress(e.target.value)}
                />
              </label>
              <label className="full">
                <span className="field-label">Emergency contact number</span>
                <input
                  className="field"
                  placeholder="+91 98400 12345"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                />
              </label>
            </div>
            {profileErr && (
              <p className="error" style={{ marginTop: 12 }}>
                {profileErr}
              </p>
            )}
            {profileMsg && (
              <p style={{ color: 'var(--green)', fontSize: 13, fontWeight: 600, marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={15} /> {profileMsg}
              </p>
            )}
            <button className="btn" type="submit" disabled={updateMutation.isPending} style={{ marginTop: 18 }}>
              {updateMutation.isPending ? 'Saving…' : 'Save changes'}
            </button>
          </form>

          <form
            className="form-card card"
            onSubmit={(e) => {
              e.preventDefault()
              setPwdMsg('')
              setPwdErr('')
              if (newPassword.length < 6) {
                setPwdErr('New password must be at least 6 characters.')
                return
              }
              passwordMutation.mutate()
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <KeyRound size={17} color="var(--green)" />
              <h2 style={{ margin: 0 }}>Account password</h2>
            </div>
            <p>{user.hasPassword ? 'Update your sign-in password.' : 'Set a password for faster sign-in.'}</p>
            <div className="form-grid">
              {user.hasPassword && (
                <label>
                  <span className="field-label">Current password</span>
                  <input
                    className="field"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </label>
              )}
              <label className={user.hasPassword ? '' : 'full'}>
                <span className="field-label">New password</span>
                <input
                  className="field"
                  type="password"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </label>
            </div>
            {pwdErr && (
              <p className="error" style={{ marginTop: 12 }}>
                {pwdErr}
              </p>
            )}
            {pwdMsg && (
              <p style={{ color: 'var(--green)', fontSize: 13, fontWeight: 600, marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Check size={15} /> {pwdMsg}
              </p>
            )}
            <button className="btn" type="submit" disabled={passwordMutation.isPending} style={{ marginTop: 18 }}>
              {passwordMutation.isPending ? 'Updating…' : user.hasPassword ? 'Update password' : 'Set password'}
            </button>
          </form>
        </div>

        <aside className="form-card card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0 }}>Your trips</h2>
              <p style={{ margin: '4px 0 0' }}>Recent bookings linked to your account</p>
            </div>
            <span className="status-pill">{bookings.length}</span>
          </div>

          {!bookings.length ? (
            <div style={{ padding: '26px 14px', textAlign: 'center', color: 'var(--muted)', border: '1px dashed var(--line)', borderRadius: 12 }}>
              <CalendarDays size={22} color="var(--green)" style={{ marginBottom: 8 }} />
              <p style={{ margin: '0 0 12px', fontSize: 13 }}>No trips booked yet.</p>
              <Link href="/book" className="btn">
                Book your first ride
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {bookings.map((b) => (
                <div
                  key={b.id}
                  style={{
                    border: '1px solid var(--line)',
                    borderRadius: 12,
                    padding: 14,
                    display: 'grid',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: 13 }}>{b.reference}</b>
                    <span className="status-pill">{b.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink)' }}>
                    <MapPin size={12} style={{ display: 'inline', marginRight: 5, color: 'var(--green)' }} />
                    {b.pickup} → {b.destination}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                    <span>
                      {b.vehicleCategory} · {formatDate(b.pickupAt)}
                    </span>
                    <b style={{ color: 'var(--ink)' }}>{money(b.totalFare)}</b>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {b.driverName ? `Driver: ${b.driverName}` : 'Driver assignment pending'}
                    </span>
                    <Link href={`/track?ref=${encodeURIComponent(b.reference)}`} className="subtle-link" style={{ fontSize: 11, color: 'var(--green)' }}>
                      Track <ArrowRight size={12} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="fare-note" style={{ marginTop: 16, marginBottom: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={15} color="var(--green)" />
            <span>Need help with a trip? Visit <Link href="/support" style={{ color: 'var(--green)', fontWeight: 700 }}>Customer support</Link>.</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
