import { AdminShell } from '@/components/admin-shell'
import { AdminResourceView } from '@/components/admin-resource-view'
export default function PricingPage(){return <AdminShell permission="pricing:view" title="Pricing"><AdminResourceView resource="pricing"/></AdminShell>}
