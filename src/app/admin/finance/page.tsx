import { AdminShell } from '@/components/admin-shell'
import { AdminResourceView } from '@/components/admin-resource-view'
export default function FinancePage(){return <AdminShell permission="finance:view" title="Finance"><AdminResourceView resource="finance"/></AdminShell>}
