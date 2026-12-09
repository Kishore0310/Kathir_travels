import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Award, CarFront, Menu, ShieldCheck, UserCog } from 'lucide-react'
import { AccountNav, SupportPhoneButton } from './account-nav'

const links = [
  ['Services', '/services'],
  ['Our fleet', '/vehicles'],
  ['Fares', '/fare-estimate'],
  ['Track ride', '/track'],
  ['About us', '/about'],
]

export function Header() {
  return (
    <>
      <div className="top-portal-bar">
        <div className="container top-portal-inner">
          <span className="top-portal-note">
            <Award size={14} color="#a16207" />
            <span>
              <b>25+ Years</b> of safe, reliable rides across Tamil Nadu
            </span>
          </span>
          <div className="top-portal-links">
            <Link href="/driver/login" className="portal-link">
              <CarFront size={13} /> Driver Login
            </Link>
            <Link href="/admin/login" className="portal-link portal-link-admin">
              <UserCog size={13} /> Admin Login
            </Link>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="container nav">
          <Link href="/" className="brand">
            <Image src="/kathir-taxi-logo.png" alt="Kathir Taxi Pollachi" width={180} height={72} priority />
          </Link>
          <nav className="desktop-nav">
            {links.map(([n, h]) => (
              <Link key={h} href={h}>
                {n}
              </Link>
            ))}
          </nav>
          <div className="nav-right">
            <SupportPhoneButton />
            <div className="desktop-account">
              <AccountNav />
            </div>
            <Link className="nav-book" href="/book">
              Book a ride <ArrowUpRight size={15} />
            </Link>
            <details className="mobile-menu">
              <summary className="menu-button" aria-label="Open navigation">
                <Menu />
              </summary>
              <nav>
                <AccountNav mobile />
                {links.map(([n, h]) => (
                  <Link key={h} href={h}>
                    {n}
                  </Link>
                ))}
                <Link href="/contact">Contact</Link>
                <Link href="/support">Support</Link>
                <Link href="/driver/login">Driver Login</Link>
                <Link href="/admin/login">Admin Login</Link>
              </nav>
            </details>
          </div>
        </div>
      </header>
    </>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Link href="/" className="brand footer-brand">
              <Image src="/kathir-taxi-logo.png" alt="Kathir Taxi Pollachi" width={200} height={80} />
            </Link>
            <p>
              25+ years of thoughtful rides for
              <br />
              wherever life takes you.
            </p>
          </div>
          <div className="footer-links">
            <div>
              <b>Explore</b>
              <Link href="/services">Our services</Link>
              <Link href="/vehicles">Our vehicles</Link>
              <Link href="/fare-estimate">Fare estimate</Link>
              <Link href="/about">About Kathir (25+ yrs)</Link>
            </div>
            <div>
              <b>Help & info</b>
              <Link href="/profile">My profile</Link>
              <Link href="/support">Customer support</Link>
              <Link href="/track">Track your ride</Link>
              <Link href="/terms">Terms of service</Link>
              <Link href="/privacy">Privacy policy</Link>
            </div>
            <div>
              <b>Portals & contact</b>
              <Link href="/driver/login">Driver dashboard login</Link>
              <Link href="/admin/login">Admin dashboard login</Link>
              <Link href="/contact">+91 93448 44496</Link>
              <a href="mailto:hello@kathirtravels.in">hello@kathirtravels.in</a>
              <span>Coimbatore, Tamil Nadu</span>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Kathir Travels. Trusted since 2001.</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={13} color="#a16207" /> Safe travels, always
          </span>
        </div>
      </div>
    </footer>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  )
}
