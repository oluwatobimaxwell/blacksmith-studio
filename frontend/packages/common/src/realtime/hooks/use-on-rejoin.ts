import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import type { ChannelKind } from '../channel-kind'
import { channelName } from '../utils/channel-name'
import { useLatest } from './use-latest'
import { useRealtimeClient } from './use-realtime-client'

/**
 * Calls `onRejoin` each time the channel is joined again after the
 * connection dropped. Whatever the server sent while it was down never
 * arrived, and nothing will send it again: this is the moment to re-read.
 *
 * Only for a channel this component also listens to; the first join is not
 * a rejoin.
 */
export function useOnRejoin(kind: ChannelKind, id: string | number, onRejoin: () => void): void {
  const client = useRealtimeClient()
  const channel = channelName(kind, id)
  const getCount = useCallback(() => client.getJoinCount(channel), [client, channel])
  const count = useSyncExternalStore(client.subscribeChanges, getCount)
  const onRejoinRef = useLatest(onRejoin)
  const first = useRef<{ channel: string; count: number } | null>(null)

  useEffect(() => {
    if (count === 0 || id === '') return
    if (first.current?.channel !== channel) {
      first.current = { channel, count }
      return
    }
    if (count > first.current.count) onRejoinRef.current()
  }, [channel, count, id, onRejoinRef])
}
