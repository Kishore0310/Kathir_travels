import { AdminShell } from '@/components/admin-shell'
import { AdminResourceView } from '@/components/admin-resource-view'
export default function BookingsPage(){return <AdminShell permission="bookings:view" title="Bookings"><AdminResourceView resource="bookings"/></AdminShell>}
