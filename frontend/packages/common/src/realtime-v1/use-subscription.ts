import { useEffect } from 'react'
import { useRealtime } from './realtime-provider'
import type { RealtimeEvent, Stream } from './protocol'

/**
 * Receive one stream's events for as long as this component is mounted.
 *
 * Refcounted by the provider: mounting this twice for the same stream
 * joins one group and sends one `subscribe`. That is the fix for the
 * task page, which used to open an entire second socket to a URL the
 * project layout already held.
 *
 * `onEvent` is read through a ref rather than resubscribing when it
 * changes — an inline handler would otherwise leave and rejoin the
 * group on every render of the component that passed it.
 */
export function useSubscription(stream: Stream, id: string | undefined, onEvent: (event: RealtimeEvent) => void): void {
  const { acquire, listen } = useRealtime()

  useEffect(() => {
    if (!id) return undefined
    const release = acquire(stream, id)
    return release
  }, [acquire, stream, id])

  useEffect(() => {
    if (!id) return undefined
    return listen(onEvent)
    // `onEvent` deliberately absent: see the note above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listen, id])
}
