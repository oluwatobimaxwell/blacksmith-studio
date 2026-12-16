import { useEffect } from 'react'
import type { ChannelKind } from '../channel-kind'
import type { EventType } from '../event-type'
import { channelName } from '../utils/channel-name'
import { matchesWhere, type ChannelWhere } from '../utils/matches-where'
import { useLatest } from './use-latest'
import { useOnRejoin } from './use-on-rejoin'
import { useRealtimeClient } from './use-realtime-client'

interface Options<TData> {
  onMessage: (data: TData) => void
  /** After the connection dropped and the channel is joined again: what it missed is to be read again. */
  onRejoin?: () => void
  /** Only messages whose data has these values. */
  where?: ChannelWhere
}

const NOTHING = () => undefined

/**
 * Hands each message of one event type on a channel to `onMessage` as it comes, keeping none of them: for a reader
 * that folds them into state of its own, such as its query's data, so a message redraws only what that changes.
 * Nothing is joined while `id` is empty.
 */
export function useChannelEvent<TData>(
  kind: ChannelKind,
  id: string | number,
  eventType: EventType,
  { onMessage, onRejoin, where }: Options<TData>,
) {
  const client = useRealtimeClient()
  const channel = channelName(kind, id)
  const latest = useLatest({ onMessage, where })

  useEffect(() => {
    if (id === '') return undefined
    return client.subscribe(channel, (message) => {
      if (message.event === eventType && matchesWhere(message.data, latest.current.where))
        latest.current.onMessage(message.data as TData)
    })
  }, [client, channel, eventType, id, latest])

  useOnRejoin(kind, id, onRejoin ?? NOTHING)
}
