'use client'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { driverApi } from '@/lib/driver-api'
import type { DriverTrip } from '@/lib/driver-types'
import { DriverGps } from '@/components/driver-gps'
import { playNotificationChime, subscribeRealtime } from '@/lib/realtime'
import {
  Bell,
  CalendarDays,
  CarFront,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`
const dateTime = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))

interface DriverIncomingAlert {
  id: string
  reference: string
  status: 'requested' | 'assigned'
  pickup: string
  destination: string
  pickupAt: string
  passengerCount: number
  passengerName?: string
  passengerPhone?: string
  vehicle: string
  estimatedFare: number
}

function TripCard({
  trip,
  onAction,
  busy,
}: {
  trip: DriverTrip
  onAction: (trip: DriverTrip, status: DriverTrip['status']) => void
  busy: boolean
}) {
  const [issue, setIssue] = useState(false)
  const [message, setMessage] = useState('')
  const [feedback, setFeedback] = useState('')
  const report = useMutation({
    mutationFn: () => driverApi.reportProblem(trip.id, message),
    onSuccess: () => {
      setFeedback('Issue sent to dispatch.')
      setIssue(false)
      setMessage('')
    },
    onError: (e) => setFeedback(e instanceof Error ? e.message : 'Could not report the issue.'),
  })

  const buttons =
    trip.status === 'requested'
      ? [
          ['Accept', 'assigned'],
          ['Decline', 'rejected'],
        ]
      : trip.status === 'assigned'
        ? [['Start trip', 'in_progress']]
        : trip.status === 'in_progress'
          ? [['Complete trip', 'completed']]
          : []

  return (
    <article className="driver-trip-card">
      <div className="driver-trip-top">
        <div>
          <span className={`trip-status status-${trip.status}`}>{trip.status.replace('_', ' ')}</span>
          <b className="driver-trip-ref">{trip.reference}</b>
        </div>
        <span className="driver-trip-time">
          <Clock3 size={14} />
          {dateTime(trip.pickupAt)}
        </span>
      </div>
      <div className="trip-route">
        <div className="route-stops">
          <i className="route-dot pickup-dot" />
          <i />
          <i className="route-dot drop-dot" />
        </div>
        <div className="route-text">
          <div>
            <small>Pickup</small>
            <b>{trip.pickup}</b>
          </div>
          <div>
            <small>Destination</small>
            <b>{trip.destination}</b>
          </div>
        </div>
      </div>
      <div className="driver-trip-meta">
        <span>
          <UserRound size={14} />
          {trip.passengerCount} passenger{trip.passengerCount === 1 ? '' : 's'}
          {trip.passengerName ? ` · ${trip.passengerName}` : ''}
        </span>
        <span>
          <CarFront size={14} />
          {trip.vehicle}
        </span>
        <b>{money(trip.estimatedFare)} est.</b>
      </div>
      {trip.passengerPhone && (
        <a className="driver-call-link" href={`tel:${trip.passengerPhone}`}>
          Call passenger · {trip.passengerPhone}
        </a>
      )}
      {feedback && (
        <p className="driver-inline-feedback" role="status">
          {feedback}
        </p>
      )}
      {issue ? (
        <form
          className="driver-issue-form"
          onSubmit={(e) => {
            e.preventDefault()
            report.mutate()
          }}
        >
          <label className="field-label" htmlFor={`issue-${trip.id}`}>
            What happened?
          </label>
          <textarea
            id={`issue-${trip.id}`}
            className="field"
            rows={3}
            minLength={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            placeholder="Describe the trip problem for dispatch"
          />
          <div className="driver-action-row">
            <button className="driver-secondary" type="button" onClick={() => setIssue(false)}>
              Cancel
            </button>
            <button className="driver-primary" disabled={report.isPending || message.trim().length < 4}>
              {report.isPending ? 'Sending…' : 'Send report'}
            </button>
          </div>
        </form>
      ) : (
        <div className="driver-action-row">
          {buttons.map(([label, status]) => (
            <button
              key={status}
              className={`driver-action ${status === 'rejected' ? 'driver-decline' : ''}`}
              disabled={busy}
              onClick={() => onAction(trip, status as DriverTrip['status'])}
            >
              {label} <ChevronRight size={15} />
            </button>
          ))}
          {trip.status !== 'completed' && trip.status !== 'rejected' && (
            <button
              className="driver-report-button"
              onClick={() => {
                setFeedback('')
                setIssue(true)
              }}
            >
              Report problem
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export function DriverDashboard() {
  const router = useRouter()
  const client = useQueryClient()
  const [tab, setTab] = useState<'Today' | 'Upcoming' | 'Completed' | 'Notifications'>('Today')
  const [actionError, setActionError] = useState('')
  const [liveConnected, setLiveConnected] = useState(false)
  const [alertQueue, setAlertQueue] = useState<DriverIncomingAlert[]>([])
  const [liveToast, setLiveToast] = useState('')

  const me = useQuery({ queryKey: ['driver', 'me'], queryFn: driverApi.me, retry: false })
  const approved = me.isSuccess && me.data !== null && me.data.verification === 'approved'
  const dashboard = useQuery({
    queryKey: ['driver', 'dashboard'],
    queryFn: driverApi.dashboard,
    enabled: me.isSuccess && me.data !== null,
    refetchInterval: approved ? 10_000 : false,
  })

  const signout = useMutation({
    mutationFn: driverApi.logout,
    onSuccess: () => {
      client.clear()
      router.replace('/driver/login')
    },
  })

  const availability = useMutation({
    mutationFn: driverApi.setOnline,
    onSuccess: () => client.invalidateQueries({ queryKey: ['driver', 'dashboard'] }),
    onError: (e) => setActionError(e instanceof Error ? e.message : 'Could not update availability.'),
  })

  const tripAction = useMutation({
    mutationFn: ({ trip, status }: { trip: Pick<DriverTrip, 'id'>; status: DriverTrip['status'] }) =>
      driverApi.tripAction(trip.id, status),
    onSuccess: (_, vars) => {
      setActionError('')
      setAlertQueue((prev) => prev.filter((item) => item.id !== vars.trip.id))
      void client.invalidateQueries({ queryKey: ['driver', 'dashboard'] })
    },
    onError: (e) => setActionError(e instanceof Error ? e.message : 'Trip update failed.'),
  })

  const markRead = useMutation({
    mutationFn: driverApi.markNotificationsRead,
    onSuccess: () => void client.invalidateQueries({ queryKey: ['driver', 'dashboard'] }),
  })

  useEffect(() => {
    if (me.isError || (me.isSuccess && me.data === null)) router.replace('/driver/login')
  }, [me.isError, me.isSuccess, me.data, router])

  useEffect(() => {
    if (!approved) return
    const unsubscribe = subscribeRealtime(
      '/driver/events',
      (eventName, payload) => {
        void client.invalidateQueries({ queryKey: ['driver', 'dashboard'] })

        if (eventName === 'trip:assigned' || eventName === 'trip:request') {
          const tripId = String(payload.id ?? payload.bookingId ?? '')
          const reference = String(payload.reference ?? '')
          if (!tripId || !reference) return
          const alert: DriverIncomingAlert = {
            id: tripId,
            reference,
            status: eventName === 'trip:request' ? 'requested' : 'assigned',
            pickup: String(payload.pickup ?? ''),
            destination: String(payload.destination ?? payload.drop ?? ''),
            pickupAt: String(payload.pickupAt ?? new Date().toISOString()),
            passengerCount: Number(payload.passengerCount ?? 1),
            passengerName: typeof payload.passengerName === 'string' ? payload.passengerName : undefined,
            passengerPhone: typeof payload.passengerPhone === 'string' ? payload.passengerPhone : undefined,
            vehicle: String(payload.vehicle ?? 'SEDAN'),
            estimatedFare: Number(payload.estimatedFare ?? 0),
          }
          setAlertQueue((prev) => (prev.some((a) => a.reference === reference) ? prev : [...prev, alert]))
          playNotificationChime()
          return
        }

        if (eventName === 'trip:updated') {
          const reference = String(payload.reference ?? '')
          const status = String(payload.status ?? '').replace(/_/g, ' ').toLowerCase()
          if (reference && status) {
            const msg = `${reference} is now ${status}.`
            setLiveToast(msg)
            if (status === 'cancelled') {
              setAlertQueue((prev) => prev.filter((item) => item.reference !== reference))
            }
            window.setTimeout(() => setLiveToast((curr) => (curr === msg ? '' : curr)), 4000)
          }
        }
      },
      setLiveConnected,
    )
    return unsubscribe
  }, [approved, client])

  useEffect(() => {
    if (tab === 'Notifications' && dashboard.data?.notifications.some((n) => !n.read)) {
      markRead.mutate()
    }
  }, [tab, dashboard.data?.notifications])

  if (me.isLoading || !me.data || dashboard.isLoading) {
    return (
      <div className="driver-loading">
        <span className="driver-spinner" />
        Loading your driver workspace…
      </div>
    )
  }

  if (me.data.verification !== 'approved') {
    return (
      <main className="driver-loading">
        <ShieldCheck size={32} />
        <h1>Approval required</h1>
        <p>This portal is available to admin-approved drivers only. Contact your fleet administrator.</p>
        <button className="driver-secondary" onClick={() => signout.mutate()}>
          Sign out
        </button>
      </main>
    )
  }

  if (dashboard.isError || !dashboard.data) {
    return (
      <div className="driver-loading">
        <p>We couldn’t load your trips.</p>
        <button className="driver-secondary" onClick={() => dashboard.refetch()}>
          Try again
        </button>
      </div>
    )
  }

  const data = dashboard.data
  const activeTrip = data.trips.today.some((t) => t.status === 'in_progress')
  const groups = {
    Today: data.trips.today,
    Upcoming: data.trips.upcoming,
    Completed: data.trips.completed,
    Notifications: [],
  }
  const tripList = groups[tab]
  const currentAlert = alertQueue[0] ?? null

  const openRideTabForAlert = (alert: DriverIncomingAlert) => {
    const endOfToday = new Date()
    endOfToday.setHours(23, 59, 59, 999)
    const isToday = new Date(alert.pickupAt).getTime() <= endOfToday.getTime()
    setTab(isToday ? 'Today' : 'Upcoming')
    setAlertQueue((prev) => prev.slice(1))
  }

  return (
    <main className="driver-app">
      <aside className="driver-sidebar">
        <div className="driver-sidebar-brand">
          <Image src="/kathir-taxi-logo.png" alt="Kathir Taxi Pollachi" width={125} height={50} />
          <small>Driver</small>
        </div>
        <div className="driver-sidebar-profile">
          {data.driver.photoUrl ? (
            <Image src={data.driver.photoUrl} alt="" width={46} height={46} />
          ) : (
            <span className="driver-avatar">
              <UserRound />
            </span>
          )}
          <div>
            <b>{data.driver.name}</b>
            <small>{data.driver.driverId}</small>
          </div>
        </div>
        <nav className="driver-nav" aria-label="Driver dashboard">
          {(['Today', 'Upcoming', 'Completed', 'Notifications'] as const).map((item, i) => {
            const count =
              item === 'Today'
                ? data.trips.today.length
                : item === 'Upcoming'
                  ? data.trips.upcoming.length
                  : item === 'Completed'
                    ? data.trips.completed.length
                    : 0
            return (
              <button key={item} className={tab === item ? 'selected' : ''} onClick={() => setTab(item)}>
                {[<CalendarDays key="today" />, <Clock3 key="upcoming" />, <Check key="completed" />, <Bell key="notifications" />][i]}
                {item}
                {item !== 'Notifications' && count > 0 && <span className="driver-nav-count">{count}</span>}
                {item === 'Notifications' && data.notifications.some((n) => !n.read) && <i />}
              </button>
            )
          })}
        </nav>
        <div className="driver-sidebar-bottom">
          <button onClick={() => signout.mutate()} disabled={signout.isPending}>
            <LogOut size={16} />
            {signout.isPending ? 'Signing out…' : 'Sign out'}
          </button>
          <small>Driver portal · v1</small>
        </div>
      </aside>
      <section className="driver-main">
        <header className="driver-topbar">
          <div>
            <span className="driver-eyebrow">
              Driver workspace · Coimbatore {liveConnected ? '· Live sync on' : ''}
            </span>
            <h1>Welcome back, {data.driver.name.split(' ')[0]}.</h1>
          </div>
          <div className="driver-top-actions">
            <button className="driver-notification-button" onClick={() => setTab('Notifications')} aria-label="Notifications">
              <Bell size={18} />
              {data.notifications.some((n) => !n.read) && <i />}
            </button>
            <button
              className={`driver-online-toggle ${data.online ? 'is-online' : ''}`}
              disabled={availability.isPending}
              onClick={() => availability.mutate(!data.online)}
            >
              <i />
              {availability.isPending ? 'Updating…' : data.online ? 'Online' : 'Go online'}
            </button>
            <button className="driver-logout-mobile" onClick={() => signout.mutate()} aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </header>
        {actionError && (
          <div className="driver-alert" role="alert">
            {actionError}
            <button onClick={() => setActionError('')} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
        <section className="driver-profile-strip">
          <div className="driver-profile-main">
            {data.driver.photoUrl ? (
              <Image className="driver-profile-photo" src={data.driver.photoUrl} alt={`${data.driver.name} profile`} width={62} height={62} />
            ) : (
              <div className="driver-profile-photo driver-empty-photo">
                <UserRound size={28} />
              </div>
            )}
            <div>
              <span className="driver-eyebrow">Your driver profile</span>
              <h2>{data.driver.name}</h2>
              <p>
                {data.driver.phone} · ID {data.driver.driverId}
              </p>
            </div>
          </div>
          <div className="driver-verifications">
            <span className="verification-pill">
              <ShieldCheck size={14} />
              Driver {data.driver.verification}
            </span>
            <span className="verification-pill">
              <Check size={14} />
              Licence {data.driver.licenceStatus}
            </span>
          </div>
          <div className="driver-vehicle">
            <CarFront size={19} />
            <span>
              <b>{data.driver.vehicle.category}</b>
              <small>{data.driver.vehicle.registration}</small>
            </span>
          </div>
        </section>
        <section className="driver-stat-grid">
          <article>
            <span>
              <CalendarDays size={16} />
              Active & upcoming
            </span>
            <b>{data.trips.today.filter((t) => t.status !== 'rejected').length + data.trips.upcoming.length}</b>
            <small>
              {data.trips.today.length} today · {data.trips.upcoming.length} upcoming
            </small>
          </article>
          <article>
            <span>
              <CircleDollarSign size={16} />
              Today’s earnings
            </span>
            <b>{money(data.earnings.today)}</b>
            <small>Week · {money(data.earnings.week)}</small>
          </article>
          <article>
            <span>
              <Check size={16} />
              Completed today
            </span>
            <b>{data.trips.completed.length}</b>
            <small>Month · {money(data.earnings.month)}</small>
          </article>
        </section>
        <DriverGps activeTrip={activeTrip} />
        <div className="driver-content-heading">
          <div>
            <span className="driver-eyebrow">Your workday</span>
            <h2>{tab === 'Today' ? 'Today’s trips' : tab === 'Upcoming' ? 'Upcoming trips' : tab === 'Completed' ? 'Completed trips' : 'Notifications'}</h2>
          </div>
          {tab !== 'Notifications' && (
            <span className="driver-count">
              {tripList.length} {tripList.length === 1 ? 'trip' : 'trips'}
            </span>
          )}
        </div>
        {tab === 'Notifications' ? (
          <div className="driver-notification-list">
            {data.notifications.map((n) => (
              <article className="driver-notification-card" key={n.id}>
                <span className="driver-notification-icon">
                  <Bell size={16} />
                </span>
                <div>
                  <b>{n.title}</b>
                  <p>{n.body}</p>
                  <small>{dateTime(n.time)}</small>
                </div>
                {!n.read && <i />}
              </article>
            ))}
            {!data.notifications.length && <p className="driver-empty">You’re all caught up.</p>}
          </div>
        ) : (
          <div className="driver-trip-list">
            {tripList.map((t) => (
              <TripCard key={t.id} trip={t} busy={tripAction.isPending} onAction={(trip, status) => tripAction.mutate({ trip, status })} />
            ))}
            {!tripList.length && (
              <div className="driver-empty">
                <span>
                  <CalendarDays size={22} />
                </span>
                <b>No {tab.toLowerCase()} trips</b>
                <small>New assignments will show here automatically.</small>
              </div>
            )}
          </div>
        )}
      </section>

      {currentAlert && (
        <section className="driver-live-popup" role="alertdialog" aria-labelledby="driver-live-popup-title">
          <header className="live-popup-head">
            <div>
              <span className="live-popup-badge is-driver">
                <i /> {currentAlert.status === 'requested' ? 'New ride request' : 'New ride assigned to you'}
                {alertQueue.length > 1 ? ` · 1 of ${alertQueue.length}` : ''}
              </span>
              <h2 id="driver-live-popup-title">
                {currentAlert.reference} · {money(currentAlert.estimatedFare)}
              </h2>
            </div>
            <button type="button" aria-label="Dismiss popup" onClick={() => setAlertQueue((prev) => prev.slice(1))}>
              <X size={16} />
            </button>
          </header>

          <div className="live-popup-body">
            <div className="live-popup-meta">
              <span>
                <UserRound size={14} /> {currentAlert.passengerName ?? 'Customer'} ({currentAlert.passengerCount}{' '}
                {currentAlert.passengerCount === 1 ? 'pax' : 'pax'})
              </span>
              {currentAlert.passengerPhone && (
                <a href={`tel:${currentAlert.passengerPhone}`}>
                  <Phone size={14} /> {currentAlert.passengerPhone}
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
                <b>{currentAlert.destination}</b>
              </div>
            </div>

            <div className="live-popup-tags">
              <span>
                <Clock3 size={13} /> {dateTime(currentAlert.pickupAt)}
              </span>
              <span>
                <CarFront size={13} /> {currentAlert.vehicle}
              </span>
            </div>

            <div className="driver-popup-actions">
              {currentAlert.status === 'requested' ? (
                <>
                  <button
                    type="button"
                    className="driver-action"
                    disabled={tripAction.isPending}
                    onClick={() => tripAction.mutate({ trip: { id: currentAlert.id }, status: 'assigned' })}
                  >
                    Accept Ride <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="driver-action driver-decline"
                    disabled={tripAction.isPending}
                    onClick={() => tripAction.mutate({ trip: { id: currentAlert.id }, status: 'rejected' })}
                  >
                    Decline
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="driver-action"
                    disabled={tripAction.isPending}
                    onClick={() => tripAction.mutate({ trip: { id: currentAlert.id }, status: 'in_progress' })}
                  >
                    Start Trip <ChevronRight size={15} />
                  </button>
                  <button type="button" className="driver-secondary" onClick={() => openRideTabForAlert(currentAlert)}>
                    View in trips
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {liveToast && !currentAlert && (
        <div className="admin-toast" role="status">
          <CarFront size={15} />
          <span>{liveToast}</span>
          <button onClick={() => setLiveToast('')} aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  )
}
