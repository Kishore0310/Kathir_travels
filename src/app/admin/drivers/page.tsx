import { AdminShell } from '@/components/admin-shell'
import { AdminResourceView } from '@/components/admin-resource-view'
export default function DriversPage(){return <AdminShell permission="drivers:view" title="Drivers"><AdminResourceView resource="drivers"/></AdminShell>}
