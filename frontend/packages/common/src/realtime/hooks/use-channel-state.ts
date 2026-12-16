import { useCallback, useSyncExternalStore } from 'react'
import type { ChannelState } from '../types'
import { useRealtimeClient } from './use-realtime-client'

export function useChannelState(channel: string): ChannelState {
  const client = useRealtimeClient()
  const getState = useCallback(() => client.getChannelState(channel), [client, channel])
  return useSyncExternalStore(client.subscribeChanges, getState)
}
