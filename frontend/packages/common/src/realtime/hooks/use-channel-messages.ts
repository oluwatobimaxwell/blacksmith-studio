import { useCallback, useEffect, useState } from 'react'
import type { EventType } from '../event-type'
import type { ChannelMessage } from '../types'
import { appendCapped } from '../utils/append-capped'
import { matchesWhere, type ChannelWhere } from '../utils/matches-where'
import { useLatest } from './use-latest'
import { useRealtimeClient } from './use-realtime-client'

interface Buffer<TData> {
  key: string
  messages: ChannelMessage<TData>[]
}

const NONE: never[] = []

/** The newest `limit` messages of `eventType` on `channel` since the channel was
 *  joined: what came before this hook mounted, then what arrives. With `where`,
 *  only the messages whose data matches it: the rest never reach React state, so
 *  a busy channel does not redraw a screen that only wants a slice of it. */
export function useChannelMessages<TData>(
  channel: string,
  eventType: EventType,
  limit: number,
  onMessage: ((message: ChannelMessage<TData>) => void) | undefined,
  enabled = true,
  where?: ChannelWhere,
) {
  const client = useRealtimeClient()
  const onMessageRef = useLatest(onMessage)
  const whereKey = where ? JSON.stringify(where) : ''
  const key = `${channel}|${eventType}|${whereKey}`
  // Read through a ref so switching event type keeps the channel joined.
  const current = useLatest({ eventType, key, limit, where })
  const [buffer, setBuffer] = useState<Buffer<TData>>({ key, messages: [] })

  useEffect(() => {
    if (!enabled) return
    // Seeded and subscribed in one go, so nothing is delivered in between.
    const { key: seedKey, eventType: seedEvent, limit: seedLimit, where: seedWhere } = current.current
    const seed = client
      .getHistory<TData>(channel, seedEvent)
      .filter((message) => matchesWhere(message.data, seedWhere))
      .slice(-seedLimit)
    if (seed.length) setBuffer({ key: seedKey, messages: seed })
    return client.subscribe(channel, (raw) => {
      const { eventType: wanted, key: bufferKey, limit: cap, where: only } = current.current
      if (raw.event !== wanted) return
      const message = raw as ChannelMessage<TData>
      if (!matchesWhere(message.data, only)) return
      setBuffer((prev) => ({
        key: bufferKey,
        messages: appendCapped(prev.key === bufferKey ? prev.messages : [], message, cap),
      }))
      onMessageRef.current?.(message)
    })
  }, [client, channel, current, onMessageRef, enabled, whereKey])

  const clear = useCallback(() => setBuffer({ key, messages: [] }), [key])

  // A buffer left over from another channel or event type is never shown.
  const messages: ChannelMessage<TData>[] = buffer.key === key ? buffer.messages : NONE
  return { messages, clear }
}
