import { Shell } from '@/components/site'
import { ProfileView } from '@/components/profile-view'

export default function ProfilePage() {
  return (
    <Shell>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Your account</span>
          <h1>Profile & trips.</h1>
          <p>Manage your personal details, saved pickup location, password, and booking history.</p>
        </div>
      </section>
      <section className="content">
        <div className="container">
          <ProfileView />
        </div>
      </section>
    </Shell>
  )
}
