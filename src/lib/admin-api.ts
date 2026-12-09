import type { AdminDashboardData, AdminPageData, AdminRecord, AdminResource, AdminUser, DriverEarningsRow } from './admin-types'
import {
  demoAction,
  demoAdminLogout,
  demoAdminMe,
  demoAdminOtp,
  demoAdminVerify,
  demoDashboard,
  demoList,
  demoRemove,
  demoSave,
} from './admin-mock-service'

const base = process.env.NEXT_PUBLIC_API_BASE_URL

const PERMISSION_ALIASES: Record<string, string[]> = {
  'dashboard.read': ['dashboard:view'],
  'bookings.read': ['bookings:view'],
  'bookings.create': ['bookings:create', 'bookings:edit'],
  'bookings.cancel': ['bookings:delete'],
  'dispatch.assign': ['bookings:assign', 'bookings:edit'],
  'drivers.read': ['drivers:view'],
  'drivers.approve': ['drivers:approve'],
  'drivers.write': ['drivers:create', 'drivers:edit', 'drivers:delete'],
  'fleet.read': ['fleet:view'],
  'fleet.write': ['fleet:create', 'fleet:edit', 'fleet:delete'],
  'fleet.assign': ['drivers:assign'],
  'pricing.read': ['pricing:view'],
  'pricing.write': ['pricing:create', 'pricing:edit', 'pricing:delete'],
  'finance.read': ['finance:view'],
  'finance.reconcile': ['finance:reconcile'],
  'payments.refund': ['finance:refund'],
  'rbac.read': ['roles:view'],
  'rbac.write': ['roles:create', 'roles:edit', 'roles:delete'],
}

function normalizeAdminUser(raw: AdminUser): AdminUser {
  const expanded = new Set<string>(raw.permissions ?? [])
  for (const perm of raw.permissions ?? []) {
    for (const alias of PERMISSION_ALIASES[perm] ?? []) expanded.add(alias)
  }
  return { ...raw, permissions: [...expanded] }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (res.status === 401) {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('admin:session-expired'))
    throw new AdminApiError('Your admin session has expired. Sign in again.', 401)
  }
  if (res.status === 403) throw new AdminApiError('Your account does not have permission to do that.', 403)
  if (!res.ok) {
    const errBody = (await res.json().catch(() => null)) as { message?: string | string[] } | null
    const msg = Array.isArray(errBody?.message) ? errBody.message.join(', ') : errBody?.message
    throw new AdminApiError(msg || 'The operation failed. Please try again.', res.status)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

export class AdminApiError extends Error {
  constructor(message: string, public status: number) {
    super(message)
    this.name = 'AdminApiError'
  }
}

function formatBookingStatus(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'Pending',
    CONFIRMED: 'Confirmed',
    DRIVER_ASSIGNED: 'Driver assigned',
    DRIVER_ARRIVING: 'Driver arriving',
    DRIVER_ARRIVED: 'Driver arrived',
    IN_PROGRESS: 'Ongoing',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
  }
  return map[status] ?? status
}

function formatBookingType(type: string): string {
  const map: Record<string, string> = {
    LOCAL: 'Local',
    OUTSTATION_ONE_WAY: 'Outstation',
    OUTSTATION_ROUND_TRIP: 'Round trip',
    AIRPORT: 'Airport',
    HOURLY: 'Hourly',
  }
  return map[type] ?? type
}

export const adminApi = {
  login: async (identifier: string, password: string) =>
    normalizeAdminUser(
      await request<AdminUser>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      }),
    ),
  requestOtp: (phone: string): Promise<{ challengeId: string; destination: string; devCode?: string }> =>
    base
      ? request<{ challengeId: string; destination: string; devCode?: string }>('/admin/auth/otp', {
          method: 'POST',
          body: JSON.stringify({ phone }),
        })
      : demoAdminOtp(phone),
  verifyOtp: async (challengeId: string, code: string) =>
    base
      ? normalizeAdminUser(
          await request<AdminUser>('/admin/auth/otp/verify', {
            method: 'POST',
            body: JSON.stringify({ challengeId, code }),
          }),
        )
      : demoAdminVerify(code),
  me: async () => (base ? normalizeAdminUser(await request<AdminUser>('/admin/me')) : demoAdminMe()),
  logout: () => (base ? request<void>('/admin/auth/logout', { method: 'POST' }) : demoAdminLogout()),
  dashboard: () => (base ? request<AdminDashboardData>('/admin/dashboard') : demoDashboard()),

  list: async (
    resource: AdminResource,
    params: { page: number; pageSize: number; search: string; status: string; type: string; dateFrom?: string; dateTo?: string },
  ): Promise<AdminPageData> => {
    if (!base) return demoList(resource, params)

    if (resource === 'bookings') {
      const qs = new URLSearchParams({
        page: String(params.page),
        limit: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
        ...(params.status ? { status: params.status } : {}),
        ...(params.type ? { type: params.type } : {}),
        ...(params.dateFrom ? { from: params.dateFrom } : {}),
        ...(params.dateTo ? { to: params.dateTo } : {}),
      })
      const data = await request<{ items: any[]; total: number; page: number; limit: number }>(`/admin/bookings?${qs}`)
      return {
        rows: data.items.map((b) => ({
          id: b.reference,
          bookingUuid: b.id,
          customer: b.contact?.name ?? 'Guest',
          mobile: b.contact?.phone ?? '',
          pickup: b.pickupAddress,
          destination: b.dropAddress,
          date: b.pickupAt ? String(b.pickupAt).slice(0, 10) : '—',
          type: formatBookingType(b.type),
          category: b.category,
          status: formatBookingStatus(b.status),
          payment: b.paymentStatus,
          fare: Number(b.totalFare ?? 0),
          driver: b.assignedDriver?.user?.displayName ?? 'Unassigned',
          driverId: b.assignedDriverId ?? '',
        })),
        total: data.total,
        page: data.page,
        pageSize: data.limit,
      }
    }

    if (resource === 'drivers') {
      const qs = new URLSearchParams({
        page: String(params.page),
        limit: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
      })
      const data = await request<{ items: any[]; total: number; page: number; limit: number }>(`/admin/drivers?${qs}`)
      const rows = data.items
        .map((d) => ({
          id: d.id,
          driverCode: d.driverCode,
          name: d.user?.displayName ?? '',
          phone: d.user?.phone ?? '',
          licence: d.licenseVerifiedAt ? 'Verified' : 'Pending',
          status: d.approval,
          vehicle: d.vehicle?.registration ?? '—',
          vehicleCategory: d.vehicle?.category ?? '',
          trips: d.isOnline ? 'Online' : 'Offline',
          earnings: d.driverCode,
        }))
        .filter((r) => !params.status || String(r.status).toLowerCase() === params.status.toLowerCase())
      return { rows, total: data.total, page: data.page, pageSize: data.limit }
    }

    if (resource === 'fleet') {
      const items = await request<any[]>('/admin/fleet/vehicles')
      const rows = items
        .map((v) => ({
          id: v.id,
          registration: v.registration,
          category: v.category,
          make: v.makeModel,
          seats: v.passengerCapacity,
          luggage: v.luggageCapacity,
          availability: v.availability,
          maintenance: v.maintenanceStatus,
          documents: v.documents?.some((doc: any) => doc.verifiedAt) ? 'Valid' : 'Pending review',
        }))
        .filter((r) => {
          const matchesSearch = !params.search || Object.values(r).join(' ').toLowerCase().includes(params.search.toLowerCase())
          const matchesType = !params.type || String(r.category).toLowerCase() === params.type.toLowerCase()
          const matchesStatus = !params.status || String(r.availability).toLowerCase() === params.status.toLowerCase()
          return matchesSearch && matchesType && matchesStatus
        })
      return { rows, total: rows.length, page: 1, pageSize: Math.max(10, rows.length) }
    }

    if (resource === 'pricing') {
      const items = await request<any[]>('/admin/pricing/rules')
      const rows = items
        .map((r) => ({
          id: r.id,
          name: r.name,
          category: r.category,
          bookingType: r.bookingType,
          baseFare: Number(r.baseFare),
          perKm: Number(r.perKm),
          hourlyRate: Number(r.hourlyRate),
          waitingPerHour: Number(r.waitingPerHour),
          driverAllowance: Number(r.driverAllowance),
          tollRule: 'Actuals',
          taxPercent: Number(r.taxPercent),
          cancellationFee: Number(r.cancellationFee),
        }))
        .filter((r) => {
          const matchesSearch = !params.search || Object.values(r).join(' ').toLowerCase().includes(params.search.toLowerCase())
          const matchesType = !params.type || String(r.category).toLowerCase() === params.type.toLowerCase()
          return matchesSearch && matchesType
        })
      return { rows, total: rows.length, page: 1, pageSize: Math.max(10, rows.length) }
    }

    if (resource === 'finance') {
      const qs = new URLSearchParams({ page: String(params.page), limit: String(params.pageSize) })
      const data = await request<{ items: any[]; total: number; page: number; limit: number }>(`/admin/finance/transactions?${qs}`)
      return {
        rows: data.items.map((tx) => ({
          id: tx.id,
          booking: tx.booking?.reference ?? '—',
          customer: tx.booking?.contact?.name ?? '—',
          amount: Number(tx.amount),
          method: tx.method,
          status: tx.status,
          date: tx.createdAt ? String(tx.createdAt).slice(0, 10) : '—',
        })),
        total: data.total,
        page: data.page,
        pageSize: data.limit,
      }
    }

    const roles = await request<any[]>('/admin/rbac/roles')
    const rows = roles.map((r) => ({
      id: r.id,
      name: r.name,
      users: r.users?.length ?? 0,
      scope: r.description ?? 'Operations',
      permissions: (r.permissions ?? []).map((p: any) => p.permission?.key).filter(Boolean).join(', '),
    }))
    return { rows, total: rows.length, page: 1, pageSize: Math.max(10, rows.length) }
  },

  save: async (resource: AdminResource, id: string | null, values: AdminRecord): Promise<AdminRecord> => {
    if (!base) return demoSave(resource, id, values)

    if (resource === 'drivers') {
      if (id) {
        return request<AdminRecord>(`/admin/drivers/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: values.name,
            phone: values.phone,
            licenseNumber: values.licenseNumber,
          }),
        })
      }
      return request<AdminRecord>('/admin/drivers', {
        method: 'POST',
        body: JSON.stringify({
          driverCode: String(values.driverCode || `DRV-${Date.now().toString().slice(-4)}`),
          name: values.name,
          phone: values.phone,
          licenseNumber: String(values.licenseNumber || 'PENDING-LICENCE'),
        }),
      })
    }

    if (resource === 'fleet') {
      const payload = {
        registration: String(values.registration ?? values.id ?? '').toUpperCase(),
        category: String(values.category ?? 'SEDAN').toUpperCase(),
        makeModel: String(values.make ?? ''),
        passengerCapacity: Number(values.seats ?? 4),
        luggageCapacity: Number(values.luggage ?? 2),
        isActive: true,
      }
      return request<AdminRecord>(id ? `/admin/fleet/vehicles/${encodeURIComponent(id)}` : '/admin/fleet/vehicles', {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      })
    }

    if (resource === 'pricing') {
      const payload = {
        name: String(values.name ?? ''),
        bookingType: String(values.bookingType ?? 'OUTSTATION_ONE_WAY'),
        category: String(values.category ?? 'SEDAN').toUpperCase(),
        baseFare: Number(values.baseFare ?? 0),
        perKm: Number(values.perKm ?? 12),
        hourlyRate: Number(values.hourlyRate ?? 0),
        waitingPerHour: Number(values.waitingPerHour ?? 0),
        driverAllowance: Number(values.driverAllowance ?? 0),
        taxPercent: Number(values.taxPercent ?? 0),
        isActive: true,
      }
      return request<AdminRecord>(id ? `/admin/pricing/rules/${encodeURIComponent(id)}` : '/admin/pricing/rules', {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      })
    }

    if (resource === 'roles' && id) {
      const permissions = String(values.permissions ?? '')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
      return request<AdminRecord>(`/admin/rbac/roles/${encodeURIComponent(id)}/permissions`, {
        method: 'POST',
        body: JSON.stringify({ permissions }),
      })
    }

    if (resource === 'roles') {
      return request<AdminRecord>('/admin/rbac/roles', {
        method: 'POST',
        body: JSON.stringify({ name: values.name, description: values.scope }),
      })
    }

    throw new AdminApiError(`Direct editing of ${resource} is handled through dedicated actions.`, 400)
  },

  remove: (resource: AdminResource, id: string) =>
    base ? Promise.reject(new AdminApiError('Records are retained for audit history and cannot be deleted.', 400)) : demoRemove(resource, id),

  action: async (resource: AdminResource, id: string, action: string, value?: string): Promise<AdminRecord> => {
    if (!base) return demoAction(resource, id, action, value)

    if (resource === 'bookings') {
      if (action === 'assign') {
        return request<AdminRecord>(`/admin/bookings/${encodeURIComponent(id)}/assign`, {
          method: 'POST',
          body: JSON.stringify({ driverId: value }),
        })
      }
      if (action === 'cancel') {
        return request<AdminRecord>(`/admin/bookings/${encodeURIComponent(id)}/cancel`, {
          method: 'POST',
          body: JSON.stringify({ reason: value || 'Cancelled by administrator' }),
        })
      }
    }

    if (resource === 'drivers') {
      if (action === 'approve' || action === 'reject' || action === 'suspend') {
        const approval = action === 'approve' ? 'APPROVED' : action === 'reject' ? 'REJECTED' : 'SUSPENDED'
        return request<AdminRecord>(`/admin/drivers/${encodeURIComponent(id)}/approval`, {
          method: 'PATCH',
          body: JSON.stringify({ approval }),
        })
      }
      if (action === 'activate') {
        return request<AdminRecord>(`/admin/drivers/${encodeURIComponent(id)}/active`, {
          method: 'PATCH',
          body: JSON.stringify({ isActive: true }),
        })
      }
      if (action === 'assign') {
        return request<AdminRecord>(`/admin/drivers/${encodeURIComponent(id)}/vehicle`, {
          method: 'POST',
          body: JSON.stringify({ vehicleId: value }),
        })
      }
    }

    if (resource === 'fleet') {
      if (action === 'availability') {
        return request<AdminRecord>(`/admin/fleet/vehicles/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ availability: value }),
        })
      }
      if (action === 'maintenance') {
        const statusMap: Record<string, string> = {
          Clear: 'CLEAR',
          'Service due': 'SERVICE_DUE',
          'In repair': 'IN_REPAIR',
        }
        return request<AdminRecord>(`/admin/fleet/vehicles/${encodeURIComponent(id)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ maintenanceStatus: statusMap[value ?? ''] ?? value }),
        })
      }
    }

    return request<AdminRecord>(`/admin/${resource}/${encodeURIComponent(id)}/actions/${action}`, {
      method: 'POST',
      body: JSON.stringify({ value }),
    })
  },

  driverHistory: async (id: string) => {
    if (!base) return import('./admin-mock-service').then((m) => m.demoDriverHistory(id))
    const data = await request<{ items: any[] }>(`/admin/drivers/${encodeURIComponent(id)}/trips`)
    return data.items.map((t) => ({
      id: t.booking?.reference ?? t.id,
      pickup: t.booking?.pickupAddress ?? '—',
      destination: t.booking?.dropAddress ?? '—',
      status: t.booking?.status ?? '—',
    }))
  },

  driverEarnings: async () => {
    if (!base) return import('./admin-mock-service').then((m) => m.demoDriverEarnings())
    const data = await request<{ items: any[] }>('/admin/finance/earnings')
    return data.items.map((e) => ({
      driverId: e.driver?.driverCode ?? e.driverId,
      name: e.driver?.user?.displayName ?? 'Driver',
      trips: 1,
      gross: Number(e.grossAmount ?? 0),
      payout: Number(e.netAmount ?? 0),
      period: e.createdAt ? String(e.createdAt).slice(0, 10) : 'Recent',
    }))
  },
}
