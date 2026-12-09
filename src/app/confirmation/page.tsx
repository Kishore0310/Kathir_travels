import { Shell } from '@/components/site'
import { Confirmation } from '@/components/confirmation'
import { Suspense } from 'react'
export default function ConfirmationPage(){return <Shell><section className="content"><div className="container"><Suspense fallback={<p>Loading your confirmation…</p>}><Confirmation/></Suspense></div></section></Shell>}
