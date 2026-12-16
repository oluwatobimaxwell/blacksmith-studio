import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { getAccessToken, subscribeTokens } from '@blacksmith/api'
import { RealtimeConnection } from './connection'
import type { RealtimeEvent, Stream } from './protocol'

type EventListener = (event: RealtimeEvent) => void

interface RealtimeContextValue {
  /** Join a stream, and leave it when the last caller releases it. */
  acquire: (stream: Stream, id: string) => () => void
  /** Listen to every inbound event. Filtering is the caller's job —
   *  a subscriber to two projects wants both. */
  listen: (listener: EventListener) => () => void
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

/**
 * The one app socket, and the bookkeeping that keeps it one.
 *
 * Three problems this exists to fix, all of them in the hooks it
 * replaces:
 *
 *   - **duplicate connections.** The task page opened a second socket
 *     to the identical URL the project layout already held. Here a
 *     subscription is refcounted, so N components asking for the same
 *     stream produce one `subscribe` and one group join.
 *   - **token rotation bouncing the socket.** The old hook had `token`
 *     in its effect deps, so every refresh tore the connection down
 *     and rebuilt it mid-session. The connection reads the token per
 *     attempt instead, and only reconnects when the server says the
 *     credential is bad.
 *   - **reconnect amnesia.** A reconnected socket used to arrive
 *     subscribed to nothing. Everything currently held is re-sent on
 *     open, which is why `subscribe` is idempotent server-side.
 */
export function RealtimeProvider({ children }: { children?: ReactNode }) {
  const connectionRef = useRef<RealtimeConnection | null>(null)
  const listeners = useRef(new Set<EventListener>())
  //: stream:id → how many components currently want it
  const held = useRef(new Map<string, number>())

  const resubscribeAll = useCallback(() => {
    for (const key of held.current.keys()) {
      const [stream, id] = splitKey(key)
      connectionRef.current?.send({
        action: 'subscribe',
        request_id: nextRequestId(),
        stream,
        id,
      })
    }
  }, [])

  useEffect(() => {
    const connection = new RealtimeConnection({
      token: () => getAccessToken(),
      onOpen: resubscribeAll,
      onFrame: (frame) => {
        if (frame.kind !== 'event') return
        for (const listener of listeners.current) listener(frame.event)
      },
      onUnauthenticated: () => {
        // Nothing to do but wait: `subscribeTokens` fires when the
        // refresh interceptor lands a new one, and that reopens.
      },
    })
    connectionRef.current = connection
    connection.open()

    // Reopen on a fresh token rather than retrying the rejected one.
    const stopWatching = subscribeTokens(() => {
      connection.close()
      connection.open()
    })

    return () => {
      stopWatching?.()
      connection.close()
      connectionRef.current = null
    }
  }, [resubscribeAll])

  const acquire = useCallback((stream: Stream, id: string) => {
    const key = `${stream}:${id}`
    const count = held.current.get(key) ?? 0
    held.current.set(key, count + 1)
    // The send below is a no-op when a child subscribes before this
    // provider's own effect has run — React fires child effects first,
    // so `connectionRef` can still be null on the very first mount.
    // `held` is what actually guarantees delivery: `onOpen` re-sends
    // everything in it, which is also what covers reconnects.
    if (count === 0) {
      connectionRef.current?.send({
        action: 'subscribe',
        request_id: nextRequestId(),
        stream,
        id,
      })
    }
    return () => {
      const remaining = (held.current.get(key) ?? 1) - 1
      if (remaining > 0) {
        held.current.set(key, remaining)
        return
      }
      held.current.delete(key)
      connectionRef.current?.send({
        action: 'unsubscribe',
        request_id: nextRequestId(),
        stream,
        id,
      })
    }
  }, [])

  const listen = useCallback((listener: EventListener) => {
    listeners.current.add(listener)
    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  const value = useMemo(() => ({ acquire, listen }), [acquire, listen])

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}

export function useRealtime(): RealtimeContextValue {
  const value = useContext(RealtimeContext)
  if (value === null) {
    throw new Error('useRealtime must be used inside a RealtimeProvider')
  }
  return value
}

let requestCounter = 0

/** Correlates a reply to the action that asked for it. Monotonic per
 *  tab; the server only echoes it back. */
function nextRequestId(): number {
  requestCounter += 1
  return requestCounter
}

function splitKey(key: string): [Stream, string] {
  const separator = key.indexOf(':')
  return [key.slice(0, separator) as Stream, key.slice(separator + 1)]
}
