import Link from 'next/link'
import { ArrowRight, Award, CarFront, Clock3, Headphones, MapPin, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { Shell } from '@/components/site'

const stats = [
  { value: '25+ Years', label: 'Road Experience', detail: 'Trusted across Coimbatore & South India since 2001' },
  { value: '1,00,000+', label: 'Safe Journeys', detail: 'Families, airport transfers, weddings & corporate trips' },
  { value: '24 / 7', label: 'Live Support', detail: 'Real human dispatch & helpline anytime you travel' },
  { value: '100%', label: 'Verified Fleet', detail: 'Inspected cars & background-checked local drivers' },
]

const pillars = [
  {
    icon: Award,
    title: '25+ Years of Local Mastery',
    body: 'For over a quarter-century, Kathir Travels has helped generations of families, tourists, and business travellers reach their destinations safely. Our drivers know every shortcut, hill route, highway stop, and temple town across Tamil Nadu and Kerala.',
  },
  {
    icon: Clock3,
    title: 'Always On Time, Every Time',
    body: 'Whether it is a 4:00 AM airport drop, an urgent hospital visit, or a weekend family trip to Ooty or Kodaikanal, our team plans ahead so your driver arrives before you even step out.',
  },
  {
    icon: Sparkles,
    title: 'Clean Cars & Clear Fares',
    body: 'Every Sedan, SUV, and Premium vehicle is cleaned and checked before dispatch. You see an honest, itemized fare estimate before you confirm — no hidden surprises at drop-off.',
  },
  {
    icon: Headphones,
    title: 'Simple for Everyone',
    body: 'Book online in under a minute, track your ride live, or call our 24/7 desk directly. We design every step so anyone — from students to senior citizens — can travel with complete confidence.',
  },
]

export default function About() {
  return (
    <Shell>
      <main>
        <section className="page-hero">
          <div className="container">
            <span className="eyebrow">Serving travellers since 2001 · 25+ years of experience</span>
            <h1>25+ years of trusted rides, built on care.</h1>
            <p>
              What started in Coimbatore over two decades ago with a commitment to punctual, courteous travel has grown
              into a trusted name for local, airport, and outstation journeys across South India.
            </p>
            <div className="hero-cta" style={{ marginTop: 22 }}>
              <Link className="btn" href="/book">
                Book your ride <ArrowRight size={16} />
              </Link>
              <Link className="btn btn-light" href="/fare-estimate">
                Check fare estimate
              </Link>
            </div>
          </div>
        </section>

        <div className="container about-stats">
          {stats.map((item) => (
            <article className="about-stat-card" key={item.label}>
              <b>{item.value}</b>
              <span>{item.label}</span>
              <small>{item.detail}</small>
            </article>
          ))}
        </div>

        <section className="content">
          <div className="container">
            <div className="section-heading" style={{ marginBottom: 16 }}>
              <div>
                <span className="eyebrow">Why riders stay with us</span>
                <h2>A quarter-century promise on every trip.</h2>
              </div>
              <p>Experience matters when you are on the road with the people you care about.</p>
            </div>

            <div className="about-pillars">
              {pillars.map((pillar) => (
                <article className="card about-pillar" key={pillar.title}>
                  <span className="service-icon">
                    <pillar.icon size={20} />
                  </span>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.body}</p>
                </article>
              ))}
            </div>

            <div
              className="card"
              style={{
                marginTop: 28,
                padding: 28,
                background: 'var(--cream)',
                display: 'grid',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="note-icon">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <span className="eyebrow">Our story & heritage</span>
                  <h2 style={{ margin: '4px 0 0', fontSize: 24 }}>Rooted in Coimbatore, trusted everywhere.</h2>
                </div>
              </div>
              <p style={{ margin: 0 }}>
                Over 25+ years of operating daily city taxis, airport pickups, pilgrimage tours, and corporate travel,
                we learned that great service comes down to three simple things: a well-maintained car, a polite driver
                who knows the road, and transparent pricing. That is why thousands of families continue to book with
                Kathir Travels year after year.
              </p>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 6, fontSize: 13, fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} color="#a16207" /> Local & Outstation Specialists
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CarFront size={15} color="#a16207" /> Sedans, SUVs & Premium Fleet
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Users size={15} color="#a16207" /> Family & Corporate Friendly
                </span>
              </div>
            </div>

            <div className="cta-band" style={{ marginTop: 42 }}>
              <div>
                <span className="eyebrow" style={{ color: '#713f12' }}>
                  25+ years on your side
                </span>
                <h2>Plan your next trip with us.</h2>
                <p>Quick booking, instant fare estimates, and verified drivers ready to pick you up.</p>
              </div>
              <Link className="btn" href="/book">
                Book a ride now <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Shell>
  )
}
