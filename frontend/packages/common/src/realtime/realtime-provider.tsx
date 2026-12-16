import type { ReactNode } from 'react'
import { useManagedClient } from './hooks/use-managed-client'
import { usePresenceBeat } from './hooks/use-presence-beat'
import type { RealtimeClient } from './realtime-client'
import { RealtimeContext } from './realtime-context'

interface RealtimeProviderProps {
  children?: ReactNode
  /** Defaults to a client on `/ws/v2/` authenticated with the api package's token. */
  client?: RealtimeClient
  /** The server refused the token; a good place to trigger a refresh. */
  onUnauthenticated?: () => void
}

export function RealtimeProvider({ children, client, onUnauthenticated }: RealtimeProviderProps) {
  const managed = useManagedClient(client, onUnauthenticated)
  usePresenceBeat(managed)
  return <RealtimeContext.Provider value={managed}>{children}</RealtimeContext.Provider>
}
