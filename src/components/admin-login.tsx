'use client'
import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { adminApi } from '@/lib/admin-api'
import { Button } from '@/components/ui/button'
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react'

const schema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter your registered 10 digit admin mobile number.'),
})

export function AdminLogin() {
  const router = useRouter()
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [challenge, setChallenge] = useState('')
  const [destination, setDestination] = useState('')
  const [devOtp, setDevOtp] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const form = useForm<{ phone: string }>({ resolver: zodResolver(schema) })

  const passwordLogin = useMutation({
    mutationFn: () => adminApi.login(identifier, password),
    onSuccess: () => router.replace('/admin'),
    onError: (e) => setError(e instanceof Error ? e.message : 'Unable to verify your credentials.'),
  })

  const request = useMutation({
    mutationFn: adminApi.requestOtp,
    onSuccess: (r) => {
      setChallenge(r.challengeId)
      setDestination(r.destination)
      setDevOtp(r.devCode ?? '')
      setError('')
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Unable to send a code.'),
  })

  const verify = useMutation({
    mutationFn: () => adminApi.verifyOtp(challenge, code),
    onSuccess: () => router.replace('/admin'),
    onError: (e) => setError(e instanceof Error ? e.message : 'Unable to verify your credentials.'),
  })

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-mark"><Image src="/kathir-taxi-logo.png" alt="Kathir Taxi Pollachi" width={180} height={72} priority /></div>
        <span className="admin-eyebrow">Kathir Travels · Secure console</span>
        <h1>{challenge ? 'Verify admin access' : 'Admin sign in'}</h1>
        <p>
          {challenge ? (
            <>
              Enter the one-time code sent to <b>{destination}</b>.
            </>
          ) : (
            'Sign in with your administrator credentials or mobile OTP.'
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
          <>
            <label className="field-label" htmlFor="adminOtp">
              One-time password
            </label>
            <input
              id="adminOtp"
              className="field admin-otp"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            {devOtp && <small className="admin-demo-hint">Development OTP: {devOtp}</small>}
            {!process.env.NEXT_PUBLIC_API_BASE_URL && (
              <small className="admin-demo-hint">Preview: 9999999999 · OTP 654321</small>
            )}
            <Button variant="admin" disabled={code.length !== 6 || verify.isPending} onClick={() => verify.mutate()}>
              {verify.isPending ? 'Verifying…' : 'Verify and continue'} <ArrowRight size={15} />
            </Button>
            <button
              className="admin-link-button"
              onClick={() => {
                setChallenge('')
                setCode('')
                setDevOtp('')
              }}
            >
              Use a different number
            </button>
          </>
        ) : mode === 'password' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setError('')
              passwordLogin.mutate()
            }}
          >
            <label className="field-label" htmlFor="adminId">
              Mobile number or email
            </label>
            <input
              id="adminId"
              className="field"
              placeholder="9876543210 or admin@kathirtravels.in"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <label className="field-label" htmlFor="adminPassword" style={{ marginTop: 14 }}>
              Password
            </label>
            <input
              id="adminPassword"
              type="password"
              className="field"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <small className="admin-demo-hint">
              Demo admin: <b>9876543210</b> · Password: <b>Admin@123</b>
            </small>
            <Button variant="admin" type="submit" disabled={passwordLogin.isPending}>
              {passwordLogin.isPending ? 'Signing in…' : 'Sign in'} <ArrowRight size={15} />
            </Button>
          </form>
        ) : (
          <form onSubmit={form.handleSubmit((v) => request.mutate(v.phone))}>
            <label className="field-label" htmlFor="adminPhone">
              Registered mobile number
            </label>
            <div className="driver-phone-input">
              <span>+91</span>
              <input
                id="adminPhone"
                type="tel"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="98765 43210"
                className="field"
                {...form.register('phone', { setValueAs: (v) => String(v).replace(/\D/g, '').slice(0, 10) })}
              />
            </div>
            {form.formState.errors.phone && <small className="error">{form.formState.errors.phone.message}</small>}
            <Button variant="admin" type="submit" disabled={request.isPending}>
              {request.isPending ? 'Sending code…' : 'Continue with OTP'} <ArrowRight size={15} />
            </Button>
          </form>
        )}

        {error && (
          <p className="admin-login-error" role="alert">
            {error}
          </p>
        )}
        <div className="admin-login-secure">
          <ShieldCheck size={16} />
          <span>Admin roles and permissions are checked by the server on every request.</span>
        </div>
        <small className="admin-login-footer">No public administrator registration</small>
      </section>
    </main>
  )
}
