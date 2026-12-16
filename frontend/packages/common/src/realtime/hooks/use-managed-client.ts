import { useEffect, useState } from 'react'
import { getTokens, subscribeTokens } from '@blacksmith/api'
import type { RealtimeClient } from '../realtime-client'
import { createDefaultClient } from '../utils/create-default-client'
import { useLatest } from './use-latest'

/**
 * Keeps the client connected while someone is signed in. Logging out
 * closes it wherever the provider sits, so a socket never outlives its
 * user; logging in opens it.
 */
export function useManagedClient(
  provided: RealtimeClient | undefined,
  onUnauthenticated: (() => void) | undefined,
): RealtimeClient {
  const onUnauthenticatedRef = useLatest(onUnauthenticated)
  const [client] = useState(() => provided ?? createDefaultClient(() => onUnauthenticatedRef.current?.()))

  useEffect(() => {
    if (getTokens()) client.open()
    const stopWatching = subscribeTokens((tokens) => {
      const status = client.getStatus()
      if (!tokens) client.close()
      else if (status === 'idle' || status === 'closed') client.open()
      else client.reauthenticate()
    })
    return () => {
      stopWatching()
      client.close()
    }
  }, [client])

  return client
}
