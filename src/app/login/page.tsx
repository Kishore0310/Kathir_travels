import { Shell } from '@/components/site'
import { CustomerAuth } from '@/components/customer-auth'

export default function LoginPage() {
  return (
    <Shell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Customer account</span>
          <h1>Sign in or create an account.</h1>
          <p>Access your saved pickup address, trip history, and faster one-click ride confirmations.</p>
        </div>
      </section>
      <section className="content">
        <div className="container">
          <CustomerAuth redirectTo="/profile" />
        </div>
      </section>
    </Shell>
  )
}
