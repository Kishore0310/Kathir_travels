'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, LogOut, Phone, UserRound } from 'lucide-react'
import { api } from '@/lib/api'

export function SupportPhoneButton() {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText('+919344844496')
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  }

  return (
    <button
      type="button"
      className="nav-phone"
      onClick={handleCopy}
      title="Copy support phone number"
      style={{
        background: 'none',
        border: 0,
        padding: 0,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        color: 'inherit',
      }}
    >
      {copied ? <Check size={13} color="var(--green)" /> : <Phone size={13} color="var(--green)" />}
      <span>{copied ? 'Copied +91 93448 44496' : '+91 93448 44496'}</span>
    </button>
  )
}

export function AccountNav({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const router = useRouter()
  const qc = useQueryClient()
  const profile = useQuery({
    queryKey: ['customer', 'profile'],
    queryFn: api.profile,
    retry: false,
    staleTime: 60_000,
  })

  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      qc.setQueryData(['customer', 'profile'], null)
      void qc.invalidateQueries({ queryKey: ['customer', 'profile'] })
      onNavigate?.()
      router.push('/')
    },
  })

  if (profile.data) {
    if (mobile) {
      return (
        <>
          <Link href="/profile" onClick={onNavigate} style={{ fontWeight: 700, color: 'var(--green)' }}>
            My profile ({profile.data.displayName.split(' ')[0]})
          </Link>
          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            style={{
              textAlign: 'left',
              padding: 10,
              borderRadius: 7,
              fontSize: 13,
              border: 0,
              background: 'none',
              color: '#a43d34',
              fontWeight: 700,
            }}
          >
            {logout.isPending ? 'Logging out…' : 'Log out'}
          </button>
        </>
      )
    }

    return (
      <div className="account-nav-group">
        <Link href="/profile" className="account-pill" title="View profile & bookings">
          <UserRound size={14} />
          <span>{profile.data.displayName.split(' ')[0]}</span>
        </Link>
        <button
          type="button"
          className="logout-pill"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
          title="Log out"
        >
          <LogOut size={13} />
          <span>{logout.isPending ? '…' : 'Log out'}</span>
        </button>
      </div>
    )
  }

  if (mobile) {
    return (
      <Link href="/login" onClick={onNavigate} style={{ fontWeight: 700, color: 'var(--green)' }}>
        Sign in / Register
      </Link>
    )
  }

  return (
    <Link href="/login" className="signin-pill">
      <UserRound size={14} />
      <span>Sign in</span>
    </Link>
  )
}
