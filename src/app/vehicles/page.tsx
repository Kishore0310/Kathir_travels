import Image from 'next/image'
import Link from 'next/link'
import { Shell } from '@/components/site'
import { vehicles } from '@/lib/mock-service'

export default function Vehicles() {
  return (
    <Shell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Our fleet</span>
          <h1>Clean Sedan & SUV cabs.</h1>
          <p>
            Choose between our comfortable Sedan (with fixed package rates and ₹12/km custom pricing) or spacious SUV
            (pricing available on request).
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="fleet-grid">
            {vehicles.map((v) => (
              <article className="fleet-card card" key={v.id}>
                <div className="fleet-photo">
                  <Image src={v.image} alt={`${v.name} vehicle`} width={600} height={320} />
                </div>
                <div className="fleet-info">
                  <div className="fleet-title">
                    <div>
                      <h3>{v.name}</h3>
                      <p>{v.detail}</p>
                    </div>
                    <span className="seat-badge">Up to {v.seats} seats</span>
                  </div>
                  <div className="specs">
                    <span>{v.bags} bags</span>
                    <span>Air conditioned</span>
                    <span>{v.id === 'sedan' ? '₹12/km custom' : 'Family & group rides'}</span>
                  </div>
                  <div className="fleet-price">
                    <span>{v.id === 'sedan' ? 'Sedan fare' : 'SUV fare'}</span>
                    <span>
                      {v.id === 'sedan' ? 'Packages from ₹1,499 · ₹12/km' : 'Price on request'}
                    </span>
                  </div>
                  {v.id === 'sedan' ? (
                    <Link href="/book" className="btn" style={{ width: '100%', marginTop: 16 }}>
                      Book Sedan
                    </Link>
                  ) : (
                    <Link href="/contact" className="btn btn-light" style={{ width: '100%', marginTop: 16 }}>
                      Request SUV quote
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  )
}
