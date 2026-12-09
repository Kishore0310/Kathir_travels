'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { driverApi } from '@/lib/driver-api'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ArrowRight, CarFront, ShieldCheck } from 'lucide-react'

const phoneSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter your registered 10 digit mobile number.'),
})

export function DriverLogin() {
  const router = useRouter()
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [challenge, setChallenge] = useState('')
  const [destination, setDestination] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')

  const form = useForm<{ phone: string }>({ resolver: zodResolver(phoneSchema) })

  const passwordLogin = useMutation({
    mutationFn: () => driverApi.login(identifier, password),
    onSuccess: () => router.replace('/driver'),
    onError: (e) => setError(e instanceof Error ? e.message : 'Invalid driver credentials.'),
  })

  const otpRequest = useMutation({
    mutationFn: driverApi.requestOtp,
    onSuccess: (r) => {
      setChallenge(r.challengeId)
      setDestination(r.destination)
      setDevOtp(r.devCode ?? '')
      setError('')
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Could not send a code. Try again.'),
  })

  const verify = useMutation({
    mutationFn: () => driverApi.verifyOtp(challenge, otp),
    onSuccess: () => router.replace('/driver'),
    onError: (e) => setError(e instanceof Error ? e.message : 'Unable to verify. Try again.'),
  })

  return (
    <main className="driver-login-page">
      <Link className="driver-back" href="/">
        <ArrowLeft size={16} /> Customer website
      </Link>
      <section className="driver-login-card">
        <div className="driver-brand">
          <Image src="/kathir-taxi-logo.png" alt="Kathir Taxi Pollachi" width={180} height={72} priority />
          <b>Driver</b>
        </div>
        <span className="driver-eyebrow">Driver portal</span>
        <h1>{challenge ? 'Verify your number.' : 'Welcome back.'}</h1>
        <p>
          {challenge ? (
            <>
              Enter the code sent to <b>{destination}</b>.
            </>
          ) : (
            'Sign in with your approved driver credentials or mobile OTP.'
          )}
        </p>

        {!challenge && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            <button
              type="button"
              className={`type-pill ${mode === 'password' ? 'active' : ''}`}
              style={{ flex: 1, fontWeight: 700 }}
              onClick={() => {
                setMode('password')
                setError('')
              }}
            >
              Password
            </button>
            <button
              type="button"
              className={`type-pill ${mode === 'otp' ? 'active' : ''}`}
              style={{ flex: 1, fontWeight: 700 }}
              onClick={() => {
                setMode('otp')
                setError('')
              }}
            >
              One-time OTP
            </button>
          </div>
        )}

        {challenge ? (
          <div>
            <label className="field-label" htmlFor="driverOtp">
              One-time password
            </label>
            <input
              id="driverOtp"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              className="field driver-otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            />
            {devOtp && <small className="driver-demo-note">Development OTP: {devOtp}</small>}
            {!process.env.NEXT_PUBLIC_API_BASE_URL && (
              <small className="driver-demo-note">Demo preview code: 123456 · approved demo number: 9876543210</small>
            )}
            <Button variant="driver" disabled={otp.length !== 6 || verify.isPending} onClick={() => verify.mutate()}>
              {verify.isPending ? 'Verifying…' : 'Verify and sign in'} <ArrowRight size={16} />
            </Button>
            <button
              className="driver-text-button"
              onClick={() => {
                setChallenge('')
                setOtp('')
                setDevOtp('')
                setError('')
              }}
            >
              Use a different number
            </button>
          </div>
        ) : mode === 'password' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setError('')
              passwordLogin.mutate()
            }}
          >
            <label className="field-label" htmlFor="driverId">
              Mobile number or email
            </label>
            <input
              id="driverId"
              className="field"
              placeholder="9876543212 or driver@kathirtravels.in"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <label className="field-label" htmlFor="driverPassword" style={{ marginTop: 14 }}>
              Password
            </label>
            <input
              id="driverPassword"
              type="password"
              className="field"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <small className="driver-demo-note">
              Demo driver: <b>9876543212</b> · Password: <b>Driver@123</b>
            </small>
            <Button variant="driver" type="submit" disabled={passwordLogin.isPending}>
              {passwordLogin.isPending ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} />
            </Button>
          </form>
        ) : (
          <form onSubmit={form.handleSubmit((v) => otpRequest.mutate(v.phone))}>
            <label className="field-label" htmlFor="driverPhone">
              Registered mobile number
            </label>
            <div className="driver-phone-input">
              <span>+91</span>
              <input
                id="driverPhone"
                autoComplete="tel-national"
                className="field"
                type="tel"
                maxLength={10}
                placeholder="98765 43212"
                {...form.register('phone')}
                onChange={(e) => {
                  form.setValue('phone', e.target.value.replace(/\D/g, '').slice(0, 10))
                }}
              />
            </div>
            {form.formState.errors.phone && <small className="error">{form.formState.errors.phone.message}</small>}
            <Button variant="driver" type="submit" disabled={otpRequest.isPending}>
              {otpRequest.isPending ? 'Sending code…' : 'Continue with OTP'} <ArrowRight size={16} />
            </Button>
          </form>
        )}

        {error && (
          <p className="driver-error" role="alert">
            {error}
          </p>
        )}
        <div className="driver-secure-note">
          <ShieldCheck size={16} />
          <span>Driver access is invite-only. Only admin-approved drivers can sign in.</span>
        </div>
        <div className="driver-login-help">Need access? Contact your fleet administrator.</div>
      </section>
      <small className="driver-legal">Kathir Travels · Secure driver access</small>
    </main>
  )
}
