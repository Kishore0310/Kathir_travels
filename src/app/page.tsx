import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, MapPin, ShieldCheck, Sparkles, Plane, Route, Headphones } from 'lucide-react'
import { Shell } from '@/components/site'
import { QuickBookBar } from '@/components/quick-book'
import { StandardTripsSection } from '@/components/standard-trips-section'
import { vehicles } from '@/lib/mock-service'

const services = [
  {
    icon: MapPin,
    title: 'Local rides',
    text: 'Get across town with a dependable driver and a comfortable car, whenever you need one.',
  },
  {
    icon: Route,
    title: 'Outstation trips',
    text: 'Take the scenic route. Fixed packages for popular spots and ₹12/km for other Sedan routes.',
  },
  {
    icon: Plane,
    title: 'Airport transfers',
    text: 'On-time airport drops (₹1,699) and pickups (₹1,799) in Sedan, with plenty of luggage room.',
  },
]

export default function Home() {
  return (
    <Shell>
      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">Trusted for 25+ years</span>
              <h1>
                Your ride,
                <br />
                <em>thoughtfully</em> done.
              </h1>
              <p>
                Book clean Sedan and SUV cabs with experienced drivers. Enjoy fixed fares on popular destinations and
                flat ₹12/km on all other Sedan routes.
              </p>
              <div className="hero-cta">
                <Link className="btn" href="/book">
                  Book your ride <ArrowRight size={16} />
                </Link>
                <Link className="subtle-link" href="/fare-estimate">
                  Check fare estimate <ArrowUpRight size={15} />
                </Link>
              </div>
              <div className="trust-row">
                <div className="trust-item">
                  <span>★</span> 25+ years experience
                </div>
                <div className="trust-item">
                  <span>★</span> Standard packages from ₹1,499
                </div>
                <div className="trust-item">
                  <span>★</span> Other Sedan rides ₹12/km
                </div>
              </div>
            </div>
            <div className="hero-image">
              <Image
                src="https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1200&q=88"
                alt="Comfortable car on a scenic road"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 50vw"
              />
              <div className="image-note">
                <span className="note-icon">
                  <ShieldCheck size={18} />
                </span>
                <span>
                  <b>Your safety comes first</b>
                  <small>Verified drivers · Clean Sedan & SUV fleet</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        <QuickBookBar />

        <StandardTripsSection />

        <section className="section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">A seat for every journey</span>
                <h2>Our fleet: Sedan & SUV.</h2>
              </div>
              <Link className="subtle-link" href="/vehicles">
                View fleet details <ArrowRight size={15} />
              </Link>
            </div>
            <div className="fleet-grid">
              {vehicles.map((v) => (
                <Link href={v.id === 'sedan' ? '/book' : '/contact'} className="fleet-card card" key={v.id}>
                  <div className="fleet-photo">
                    <Image src={v.image} alt={v.name} width={600} height={320} />
                  </div>
                  <div className="fleet-info">
                    <div className="fleet-title">
                      <div>
                        <h3>{v.name}</h3>
                        <p>{v.detail}</p>
                      </div>
                      <span className="seat-badge">{v.seats} seats</span>
                    </div>
                    <div className="specs">
                      <span>{v.bags} bags</span>
                      <span>{v.ac ? 'Air conditioning' : 'Non AC'}</span>
                      <span>
                        {v.id === 'sedan' ? '₹12/km · Packages from ₹1,499' : 'Price on request'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 8 }}>
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Wherever you’re headed</span>
                <h2>
                  One ride for every kind
                  <br />
                  of day.
                </h2>
              </div>
              <p>From quick errands to family outstation trips, booking takes less than a minute.</p>
            </div>
            <div className="services-grid">
              {services.map((s) => (
                <Link className="service-card card" href="/services" key={s.title}>
                  <span className="service-icon">
                    <s.icon size={20} />
                  </span>
                  <ArrowUpRight className="arrow-circle" size={17} />
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="section why">
          <div className="container why-grid">
            <div className="why-image">
              <Image
                src="https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=1000&q=85"
                alt="A clean car ready for a journey"
                width={900}
                height={600}
              />
            </div>
            <div className="why-copy">
              <span className="eyebrow">25+ Years · The Kathir difference</span>
              <h2>
                Simple booking,
                <br />
                dependable rides.
              </h2>
              <p>
                With over 25 years on the road across Tamil Nadu, we make travel simple for first-time riders, seniors,
                families, and business travellers alike.
              </p>
              <div className="benefit">
                <span className="benefit-icon">
                  <ShieldCheck size={17} />
                </span>
                <div>
                  <h4>Experienced, verified drivers</h4>
                  <p>Courteous local drivers who know the highways and value your time.</p>
                </div>
              </div>
              <div className="benefit">
                <span className="benefit-icon">
                  <Sparkles size={17} />
                </span>
                <div>
                  <h4>Clean cars & transparent fares</h4>
                  <p>Fixed Sedan rates on popular trips and flat ₹12/km on all other Sedan routes.</p>
                </div>
              </div>
              <div className="benefit">
                <span className="benefit-icon">
                  <Headphones size={17} />
                </span>
                <div>
                  <h4>Always someone to call</h4>
                  <p>Friendly round-the-clock support from pickup to drop-off.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-band">
              <div>
                <span className="eyebrow" style={{ color: '#713f12' }}>
                  Your next journey starts here
                </span>
                <h2>Ready when you are.</h2>
                <p>Book a standard Sedan package or custom ₹12/km trip in seconds.</p>
              </div>
              <Link className="btn" href="/book">
                Book a ride <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Shell>
  )
}
