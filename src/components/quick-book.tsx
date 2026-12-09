'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight } from 'lucide-react'

export function QuickBookBar() {
  const router = useRouter()
  const [pickup, setPickup] = useState('')
  const [drop, setDrop] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (pickup.trim()) params.set('pickup', pickup.trim())
    if (drop.trim()) params.set('drop', drop.trim())
    if (date) params.set('date', date)
    if (time) params.set('time', time)
    const query = params.toString()
    router.push(query ? `/book?${query}` : '/book')
  }

  return (
    <div className="container quick-book-wrap">
      <form className="quick-book card" onSubmit={handleSubmit}>
        <label>
          <span className="field-label">Pickup location</span>
          <input
            className="field"
            placeholder="Where from?"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
          />
        </label>
        <label>
          <span className="field-label">Drop-off location</span>
          <input
            className="field"
            placeholder="Where to?"
            value={drop}
            onChange={(e) => setDrop(e.target.value)}
          />
        </label>
        <label>
          <span className="field-label">Pickup date</span>
          <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          <span className="field-label">Pickup time</span>
          <input className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <button className="btn" type="submit">
          Find a ride <ArrowRight size={15} />
        </button>
      </form>
    </div>
  )
}
