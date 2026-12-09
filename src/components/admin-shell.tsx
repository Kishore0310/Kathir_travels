'use client'
import Image from 'next/image'
import Link from 'next/link'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AdminUser } from '@/lib/admin-types'
import { AdminApiError, adminApi } from '@/lib/admin-api'
import { playNotificationChime, subscribeRealtime } from '@/lib/realtime'
import { Button } from '@/components/ui/button'
import {
  Activity,
  Banknote,
  Bell,
  CarFront,
  Check,
  ChevronLeft,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Settings2,
  Shield,
  UserRound,
  Users,
  X,
} from 'lucide-react'

const context = createContext<AdminUser | null>(null)
export function useAdmin() {
  const value = useContext(context)
  if (!value) throw new Error('useAdmin must be used inside AdminShell')
  return value
}

interface IncomingBookingPopup {
  id: string
  reference: string
  customerName: string
  customerPhone: string
  pickup: string
  drop: string
  pickupAt: string
  type: string
  category: string
  passengerCount: number
  totalFare: number
  createdAt: string
}

interface LiveFeedItem {
  id: string
  title: string
  body: string
  time: string
  reference?: string
}

const nav: { label: string; path: string; permission: string; icon: React.ReactNode }[] = [
  { label: 'Overview', path: '/admin', permission: 'dashboard:view', icon: <LayoutDashboard /> },
  { label: 'Bookings', path: '/admin/bookings', permission: 'bookings:view', icon: <ClipboardList /> },
  { label: 'Drivers', path: '/admin/drivers', permission: 'drivers:view', icon: <Users /> },
  { label: 'Fleet', path: '/admin/fleet', permission: 'fleet:view', icon: <CarFront /> },
  { label: 'Pricing', path: '/admin/pricing', permission: 'pricing:view', icon: <Settings2 /> },
  { label: 'Finance', path: '/admin/finance', permission: 'finance:view', icon: <Banknote /> },
  { label: 'Roles & access', path: '/admin/roles', permission: 'roles:view', icon: <Shield /> },
]

function formatShortDateTime(iso: string) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function AdminShell({
  children,
  permission = 'dashboard:view',
  title,
}: {
  children: React.ReactNode
  permission?: string
  title: string
}) {
  const router = useRouter()
  const path = usePathname()
  const qc = useQueryClient()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [liveConnected, setLiveConnected] = useState(false)
  const [incomingQueue, setIncomingQueue] = useState<IncomingBookingPopup[]>([])
  const [selectedDriverId, setSelectedDriverId] = useState('')
  const [assignMessage, setAssignMessage] = useState('')
  const [assignError, setAssignError] = useState('')
  const [liveToast, setLiveToast] = useState('')
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [liveFeed, setLiveFeed] = useState<LiveFeedItem[]>([])

  const me = useQuery({ queryKey: ['admin', 'me'], queryFn: adminApi.me, retry: false })
  const logout = useMutation({
    mutationFn: adminApi.logout,
    onSuccess: () => {
      qc.clear()
      router.replace('/admin/login')
    },
  })

  const canViewDashboard = Boolean(me.data?.permissions.includes('dashboard:view'))
  const canAssign = Boolean(me.data?.permissions.includes('bookings:assign'))

  const driverOptionsQuery = useQuery({
    queryKey: ['admin', 'drivers', 'assign-options'],
    queryFn: () => adminApi.list('drivers', { page: 1, pageSize: 50, search: '', status: 'APPROVED', type: '' }),
    enabled: canViewDashboard && canAssign,
  })

  const currentAlert = incomingQueue[0] ?? null

  const sortedDrivers = useMemo(() => {
    const rows = driverOptionsQuery.data?.rows ?? []
    if (!currentAlert) return rows
    const matching = rows.filter(
      (d) =>
        String(d.vehicleCategory ?? '').toUpperCase() === currentAlert.category.toUpperCase() &&
        String(d.vehicle ?? '—') !== '—',
    )
    const others = rows.filter((d) => !matching.includes(d))
    return [...matching, ...others]
  }, [driverOptionsQuery.data?.rows, currentAlert])

  useEffect(() => {
    if (!currentAlert) {
      setSelectedDriverId('')
      return
    }
    setAssignError('')
    setAssignMessage('')
    const firstMatch = sortedDrivers.find(
      (d) =>
        String(d.vehicleCategory ?? '').toUpperCase() === currentAlert.category.toUpperCase() &&
        String(d.vehicle ?? '—') !== '—',
    )
    setSelectedDriverId(String(firstMatch?.id ?? sortedDrivers[0]?.id ?? ''))
  }, [currentAlert?.reference, currentAlert?.category, sortedDrivers])

  const assignMutation = useMutation({
    mutationFn: async ({ reference, driverId }: { reference: string; driverId: string }) =>
      adminApi.action('bookings', reference, 'assign', driverId),
    onSuccess: (_, vars) => {
      const driver = sortedDrivers.find((d) => String(d.id) === vars.driverId)
      const driverName = driver ? String(driver.name) : 'driver'
      setAssignError('')
      setAssignMessage(`Mapped ${vars.reference} to ${driverName}. Driver notified live!`)
      void qc.invalidateQueries({ queryKey: ['admin'] })
      window.setTimeout(() => {
        setIncomingQueue((prev) => prev.filter((item) => item.reference !== vars.reference))
        setAssignMessage('')
      }, 1400)
    },
    onError: (err) => {
      setAssignMessage('')
      setAssignError(err instanceof Error ? err.message : 'Could not map booking to driver.')
    },
  })

  useEffect(() => {
    if ((me.error instanceof AdminApiError && (me.error.status === 401 || me.error.status === 403)) || (me.isSuccess && me.data === null)) {
      router.replace('/admin/login')
    }
  }, [me.error, me.isSuccess, me.data, router])

  useEffect(() => {
    const expired = () => {
      qc.clear()
      router.replace('/admin/login?expired=1')
    }
    window.addEventListener('admin:session-expired', expired)
    return () => window.removeEventListener('admin:session-expired', expired)
  }, [qc, router])

  useEffect(() => {
    if (!canViewDashboard) return
    const unsubscribe = subscribeRealtime(
      '/admin/events',
      (eventName, payload) => {
        void qc.invalidateQueries({ queryKey: ['admin'] })

        if (eventName === 'booking:created') {
          const reference = String(payload.reference ?? '')
          if (!reference) return
          const item: IncomingBookingPopup = {
            id: String(payload.id ?? reference),
            reference,
            customerName: String(payload.customerName ?? 'Customer'),
            customerPhone: String(payload.customerPhone ?? ''),
            pickup: String(payload.pickup ?? ''),
            drop: String(payload.drop ?? ''),
            pickupAt: String(payload.pickupAt ?? ''),
            type: String(payload.type ?? ''),
            category: String(payload.category ?? 'SEDAN'),
            passengerCount: Number(payload.passengerCount ?? 1),
            totalFare: Number(payload.totalFare ?? 0),
            createdAt: String(payload.createdAt ?? new Date().toISOString()),
          }
          setIncomingQueue((prev) => (prev.some((x) => x.reference === reference) ? prev : [...prev, item]))
          setLiveFeed((prev) => [
            {
              id: `${reference}-${Date.now()}`,
              title: `New booking · ${reference}`,
              body: `${item.customerName}: ${item.pickup} → ${item.drop} (₹${item.totalFare.toLocaleString('en-IN')})`,
              time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
              reference,
            },
            ...prev.slice(0, 11),
          ])
          playNotificationChime()
          return
        }

        if (eventName === 'booking:status' || eventName === 'booking:updated') {
          const reference = String(payload.reference ?? '')
          const status = String(payload.status ?? '')
          const driverName = typeof payload.driverName === 'string' ? payload.driverName : ''
          if (reference && status) {
            const readableStatus = status.replace(/_/g, ' ').toLowerCase()
            const summary = driverName
              ? `${reference} · ${readableStatus} (${driverName})`
              : `${reference} updated to ${readableStatus}`
            setLiveToast(summary)
            setLiveFeed((prev) => [
              {
                id: `${reference}-${status}-${Date.now()}`,
                title: `Booking ${reference}`,
                body: summary,
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                reference,
              },
              ...prev.slice(0, 11),
            ])
            window.setTimeout(() => {
              setLiveToast((current) => (current === summary ? '' : current))
            }, 4000)
          }
        }
      },
      setLiveConnected,
    )
    return unsubscribe
  }, [canViewDashboard, qc])

  if (me.isLoading || !me.data) {
    return (
      <div className="admin-loading">
        <span className="driver-spinner" />
        Verifying admin session…
      </div>
    )
  }

  const user = me.data
  const allowed = user.permissions.includes(permission)
  const visible = nav.filter((item) => user.permissions.includes(item.permission))

  return (
    <context.Provider value={user}>
      <div className="admin-app">
        <aside className={`admin-sidebar ${mobileOpen ? 'open' : ''}`}>
          <div className="admin-sidebar-brand">
            <Image src="/kathir-taxi-logo.png" alt="Kathir Taxi Pollachi" width={125} height={50} />
            <b><small>OPERATIONS</small></b>
            <button
              aria-label="Close menu"
              className="admin-sidebar-close"
              onClick={(e) => {
                e.preventDefault()
                setMobileOpen(false)
              }}
            >
              <X size={17} />
            </button>
          </div>
          <div className="admin-sidebar-label">WORKSPACE</div>
          <nav>
            {visible.map((item) => (
              <Link
                className={path === item.path ? 'active' : ''}
                key={item.path}
                href={item.path}
                onClick={() => setMobileOpen(false)}
              >
                {item.icon}
                <span>{item.label}</span>
                <ChevronLeft className="admin-nav-arrow" size={13} />
              </Link>
            ))}
          </nav>
          <div className="admin-sidebar-foot">
            <span className="admin-avatar">
              {user.name
                .split(' ')
                .map((x) => x[0])
                .join('')
                .slice(0, 2)}
            </span>
            <span className="admin-user-info">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </span>
            <button aria-label="Sign out" onClick={() => logout.mutate()}>
              <LogOut size={16} />
            </button>
          </div>
        </aside>
        <div className="admin-main">
          <header className="admin-topbar">
            <button className="admin-menu-toggle" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <Menu size={18} />
            </button>
            <div>
              <span>Operations / {title}</span>
              <b>{title}</b>
            </div>
            <div className="admin-top-right">
              <div className="admin-alert-anchor">
                <button
                  type="button"
                  className="admin-bell-btn"
                  aria-label="Live booking alerts"
                  onClick={() => setAlertsOpen((v) => !v)}
                >
                  <Bell size={16} />
                  {(incomingQueue.length > 0 || liveFeed.length > 0) && (
                    <span className="admin-bell-badge">{incomingQueue.length || liveFeed.length}</span>
                  )}
                </button>
                {alertsOpen && (
                  <div className="admin-alerts-popover" role="region" aria-label="Recent live alerts">
                    <div className="admin-alerts-popover-head">
                      <b>Live booking feed</b>
                      <button type="button" onClick={() => setAlertsOpen(false)} aria-label="Close alerts">
                        <X size={14} />
                      </button>
                    </div>
                    {liveFeed.length ? (
                      <div className="admin-alerts-list">
                        {liveFeed.map((item) => (
                          <div key={item.id} className="admin-alert-item">
                            <div>
                              <b>{item.title}</b>
                              <small>{item.time}</small>
                            </div>
                            <p>{item.body}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="admin-alerts-empty">No new live alerts yet. New customer bookings will pop up automatically.</p>
                    )}
                  </div>
                )}
              </div>
              <span className={`admin-session ${liveConnected ? 'is-live' : ''}`}>
                <i />
                {liveConnected ? 'Live sync on' : 'Secure session'}
              </span>
              <button className="admin-logout" onClick={() => logout.mutate()} disabled={logout.isPending}>
                <LogOut size={15} />
                {logout.isPending ? 'Signing out' : 'Sign out'}
              </button>
            </div>
          </header>
          <main className="admin-page">
            {allowed ? (
              children
            ) : (
              <div className="admin-denied">
                <Shield size={28} />
                <h1>Access restricted</h1>
                <p>Your assigned role does not include permission to view {title.toLowerCase()}.</p>
              </div>
            )}
          </main>
        </div>

        {currentAlert && (
          <section className="admin-live-popup" role="alertdialog" aria-labelledby="admin-live-popup-title">
            <header className="live-popup-head">
              <div>
                <span className="live-popup-badge">
                  <i /> New booking received{incomingQueue.length > 1 ? ` · 1 of ${incomingQueue.length}` : ''}
                </span>
                <h2 id="admin-live-popup-title">
                  {currentAlert.reference} · ₹{currentAlert.totalFare.toLocaleString('en-IN')}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Dismiss popup"
                onClick={() => setIncomingQueue((prev) => prev.slice(1))}
              >
                <X size={16} />
              </button>
            </header>

            <div className="live-popup-body">
              <div className="live-popup-meta">
                <span>
                  <UserRound size={14} /> {currentAlert.customerName}
                </span>
                {currentAlert.customerPhone && (
                  <a href={`tel:${currentAlert.customerPhone}`}>
                    <Phone size={14} /> {currentAlert.customerPhone}
                  </a>
                )}
              </div>

              <div className="live-popup-route">
                <div>
                  <small>Pickup</small>
                  <b>
                    <MapPin size={13} /> {currentAlert.pickup}
                  </b>
                </div>
                <div>
                  <small>Destination</small>
                  <b>{currentAlert.drop}</b>
                </div>
              </div>

              <div className="live-popup-tags">
                <span>
                  <Clock3 size={13} /> {formatShortDateTime(currentAlert.pickupAt)}
                </span>
                <span>
                  <CarFront size={13} /> {currentAlert.category} · {currentAlert.passengerCount}{' '}
                  {currentAlert.passengerCount === 1 ? 'pax' : 'pax'}
                </span>
              </div>

              {canAssign && (
                <div className="live-popup-assign">
                  <label htmlFor="popup-driver-select">Map to driver immediately</label>
                  <div className="live-popup-assign-row">
                    <select
                      id="popup-driver-select"
                      className="field"
                      value={selectedDriverId}
                      onChange={(e) => setSelectedDriverId(e.target.value)}
                      disabled={assignMutation.isPending}
                    >
                      {sortedDrivers.length ? (
                        sortedDrivers.map((d) => {
                          const sameCat =
                            String(d.vehicleCategory ?? '').toUpperCase() === currentAlert.category.toUpperCase()
                          return (
                            <option key={String(d.id)} value={String(d.id)} disabled={!sameCat}>
                              {String(d.name)} · {String(d.vehicle ?? 'No vehicle')} (
                              {String(d.vehicleCategory || 'No category')}
                              {sameCat ? '' : ' — mismatch'})
                            </option>
                          )
                        })
                      ) : (
                        <option value="">No approved drivers found</option>
                      )}
                    </select>
                    <Button
                      variant="admin"
                      disabled={assignMutation.isPending || !selectedDriverId}
                      onClick={() =>
                        assignMutation.mutate({
                          reference: currentAlert.reference,
                          driverId: selectedDriverId,
                        })
                      }
                    >
                      {assignMutation.isPending ? 'Mapping…' : 'Assign Driver'}
                    </Button>
                  </div>
                </div>
              )}

              {assignMessage && (
                <p className="live-popup-success" role="status">
                  <Check size={14} /> {assignMessage}
                </p>
              )}
              {assignError && (
                <p className="live-popup-error" role="alert">
                  {assignError}
                </p>
              )}
            </div>

            <footer className="live-popup-foot">
              <Link href="/admin/bookings" onClick={() => setIncomingQueue((prev) => prev.slice(1))}>
                Open bookings workspace
              </Link>
              <button type="button" onClick={() => setIncomingQueue((prev) => prev.slice(1))}>
                Dismiss
              </button>
            </footer>
          </section>
        )}

        {liveToast && !currentAlert && (
          <div className="admin-toast" role="status">
            <Activity size={15} />
            <span>{liveToast}</span>
            <button onClick={() => setLiveToast('')} aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        )}
      </div>
    </context.Provider>
  )
}
