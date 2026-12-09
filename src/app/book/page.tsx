import { Shell } from '@/components/site'
import { BookingForm } from '@/components/booking-form'
export default function BookPage(){return <Shell><section className="page-hero"><div className="container"><span className="eyebrow">Simple, from the start</span><h1>Book your ride.</h1><p>Tell us where you’re going. We’ll take care of the rest.</p></div></section><section className="content"><div className="container"><BookingForm/></div></section></Shell>}
