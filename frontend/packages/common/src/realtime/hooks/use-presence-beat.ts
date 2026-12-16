import { useEffect } from 'react'
import type { RealtimeClient } from '../realtime-client'
import { BEAT_MS, INPUT_EVENTS, isInUse } from '../utils/presence'

/** While this tab is visible and in use, tells the server the person is here: when it opens, when the socket
 *  (re)connects, and every `BEAT_MS`. It says nothing when hidden or idle, and the server's mark lapses. */
export function usePresenceBeat(client: RealtimeClient) {
  useEffect(() => {
    let lastInputAt = Date.now()
    let wasOpen = client.getStatus() === 'open'
    const touched = () => {
      lastInputAt = Date.now()
    }
    const beat = () => {
      if (client.getStatus() !== 'open') return
      if (isInUse({ isHidden: document.hidden, lastInputAt, now: Date.now() })) client.here().catch(() => undefined)
    }
    const onVisibility = () => {
      if (document.hidden) return
      touched()
      beat()
    }
    const stopWatching = client.subscribeChanges(() => {
      const isOpen = client.getStatus() === 'open'
      if (isOpen && !wasOpen) beat()
      wasOpen = isOpen
    })

    for (const event of INPUT_EVENTS) window.addEventListener(event, touched, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    const timer = window.setInterval(beat, BEAT_MS)
    beat()

    return () => {
      for (const event of INPUT_EVENTS) window.removeEventListener(event, touched)
      document.removeEventListener('visibilitychange', onVisibility)
      window.clearInterval(timer)
      stopWatching()
    }
  }, [client])
}
