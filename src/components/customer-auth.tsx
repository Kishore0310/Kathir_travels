'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, KeyRound, Mail, Phone, ShieldCheck, UserRound } from 'lucide-react'
import { api } from '@/lib/api'

export function CustomerAuth({
  redirectTo = '/profile',
  onAuthenticated,
}: {
  redirectTo?: string
  onAuthenticated?: () => void
}) {
  const router = useRouter()
  const qc = useQueryClient()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const finishAuth = () => {
    setError('')
    void qc.invalidateQueries({ queryKey: ['customer', 'profile'] })
    if (onAuthenticated) {
      onAuthenticated()
      return
    }
    router.push(redirectTo)
  }

  const loginMutation = useMutation({
    mutationFn: () => api.login(identifier, password),
    onSuccess: finishAuth,
    onError: (e) => setError(e instanceof Error ? e.message : 'Unable to sign in.'),
  })

  const registerMutation = useMutation({
    mutationFn: () =>
      api.register({
        name: name.trim(),
        phone: phone.replace(/\D/g, '').slice(0, 10),
        email: email.trim() || undefined,
        password,
      }),
    onSuccess: finishAuth,
    onError: (e) => setError(e instanceof Error ? e.message : 'Unable to create account.'),
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setError('Enter your mobile number or email and password.')
        return
      }
      loginMutation.mutate()
      return
    }
    if (name.trim().length < 2) {
      setError('Enter your full name.')
      return
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(0, 10))) {
      setError('Enter a valid 10 digit mobile number.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    registerMutation.mutate()
  }

  const pending = loginMutation.isPending || registerMutation.isPending

  return (
    <div className="form-card card" style={{ maxWidth: 480, margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button
          type="button"
          className={`type-pill ${mode === 'login' ? 'active' : ''}`}
          style={{ flex: 1, fontWeight: 700 }}
          onClick={() => {
            setMode('login')
            setError('')
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          className={`type-pill ${mode === 'register' ? 'active' : ''}`}
          style={{ flex: 1, fontWeight: 700 }}
          onClick={() => {
            setMode('register')
            setError('')
          }}
        >
          Create account
        </button>
      </div>

      <h2>{mode === 'login' ? 'Welcome back' : 'Create your travel account'}</h2>
      <p>
        {mode === 'login'
          ? 'Sign in with your mobile number or email to book faster and manage your trips.'
          : 'Save your pickup details, track rides, and skip repeated verification.'}
      </p>

      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        {mode === 'register' && (
          <>
            <label>
              <span className="field-label">Full name</span>
              <div style={{ position: 'relative' }}>
                <input
                  className="field"
                  placeholder="Meera Krishnan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </label>
            <label>
              <span className="field-label">Mobile number</span>
              <input
                className="field"
                type="tel"
                maxLength={10}
                placeholder="9876543211"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                required
              />
            </label>
            <label>
              <span className="field-label">Email address (optional)</span>
              <input
                className="field"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </>
        )}

        {mode === 'login' && (
          <label>
            <span className="field-label">Mobile number or email</span>
            <input
              className="field"
              placeholder="9876543211 or customer@kathirtravels.in"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </label>
        )}

        <label>
          <span className="field-label">Password</span>
          <input
            className="field"
            type="password"
            placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {error && (
          <p className="error" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        <button className="btn" type="submit" disabled={pending} style={{ width: '100%', marginTop: 4 }}>
          {pending ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          <ArrowRight size={15} />
        </button>
      </form>

      <div className="fare-note" style={{ marginTop: 18, marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>
          <ShieldCheck size={14} color="var(--green)" />
          <span>Demo customer credentials</span>
        </div>
        <div style={{ display: 'grid', gap: 4 }}>
          <span>
            <Phone size={11} style={{ display: 'inline', marginRight: 5 }} />
            Mobile: <b>9876543211</b> · <Mail size={11} style={{ display: 'inline', marginRight: 4 }} />
            <b>customer@kathirtravels.in</b>
          </span>
          <span>
            <KeyRound size={11} style={{ display: 'inline', marginRight: 5 }} />
            Password: <b>Customer@123</b>
          </span>
        </div>
        {mode === 'login' && (
          <button
            type="button"
            className="subtle-link"
            style={{ border: 0, background: 'none', padding: 0, marginTop: 8, color: 'var(--green)', cursor: 'pointer' }}
            onClick={() => {
              setIdentifier('9876543211')
              setPassword('Customer@123')
              setError('')
            }}
          >
            <UserRound size={13} /> Fill demo customer account
          </button>
        )}
      </div>

      <p style={{ margin: '14px 0 0', textAlign: 'center', fontSize: 12, color: 'var(--muted)' }}>
        Are you a driver?{' '}
        <a href="/driver/login" style={{ color: 'var(--green)', fontWeight: 700 }}>
          Sign in at Driver Portal
        </a>{' '}
        to accept rides.
      </p>
    </div>
  )
}
