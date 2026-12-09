import { AdminShell } from '@/components/admin-shell'
import { AdminResourceView } from '@/components/admin-resource-view'
export default function FleetPage(){return <AdminShell permission="fleet:view" title="Fleet"><AdminResourceView resource="fleet"/></AdminShell>}
