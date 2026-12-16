import { useSyncExternalStore } from 'react'
import type { ConnectionStatus } from '../types'
import { useRealtimeClient } from './use-realtime-client'

export function useConnectionStatus(): ConnectionStatus {
  const client = useRealtimeClient()
  return useSyncExternalStore(client.subscribeChanges, client.getStatus)
}
