import { Shell } from '@/components/site'
import { TrackBooking } from '@/components/track-booking'
export default function TrackPage(){return <Shell><section className="page-hero"><div className="container"><span className="eyebrow">Your journey, at a glance</span><h1>Track your ride.</h1><p>Use your booking reference and mobile verification to see your trip details.</p></div></section><section className="content"><div className="container"><TrackBooking/></div></section></Shell>}
