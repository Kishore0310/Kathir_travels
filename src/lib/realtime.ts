'use client'

export type RealtimeHandler = (eventName: string, payload: Record<string, unknown>) => void

export function playNotificationChime() {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const notes = [659.25, 880]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = ctx.currentTime + idx * 0.11
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.24)
    })
    window.setTimeout(() => void ctx.close().catch(() => undefined), 650)
  } catch {
    // Ignore browser autoplay restrictions silently.
  }
}

export function subscribeRealtime(
  path: string,
  onEvent: RealtimeHandler,
  onStatusChange?: (connected: boolean) => void,
): () => void {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL
  if (typeof window === 'undefined' || !base || typeof EventSource === 'undefined') {
    onStatusChange?.(false)
    return () => undefined
  }

  let closed = false
  let source: EventSource | null = null
  let reconnectTimer: number | null = null

  const connect = () => {
    if (closed) return
    const url = `${base}${path}`
    source = new EventSource(url, { withCredentials: true })

    source.onopen = () => {
      onStatusChange?.(true)
    }

    source.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as Record<string, unknown>
        const eventName = typeof parsed.event === 'string' ? parsed.event : 'message'
        if (eventName === 'ping') return
        if (eventName === 'connected') {
          onStatusChange?.(true)
          return
        }
        onEvent(eventName, parsed)
      } catch {
        // Ignore malformed frame.
      }
    }

    source.onerror = () => {
      onStatusChange?.(false)
      source?.close()
      source = null
      if (!closed && reconnectTimer === null) {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null
          connect()
        }, 2500)
      }
    }
  }

  connect()

  return () => {
    closed = true
    if (reconnectTimer !== null) window.clearTimeout(reconnectTimer)
    source?.close()
    onStatusChange?.(false)
  }
}
