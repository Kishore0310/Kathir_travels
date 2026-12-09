import { AdminShell } from '@/components/admin-shell'
import { AdminResourceView } from '@/components/admin-resource-view'
export default function RolesPage(){return <AdminShell permission="roles:view" title="Roles & access"><AdminResourceView resource="roles"/></AdminShell>}
