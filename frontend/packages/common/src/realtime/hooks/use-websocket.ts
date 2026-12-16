import { useCallback } from 'react'
import type { ChannelKind } from '../channel-kind'
import { RealtimeError } from '../realtime-error'
import type { EventType } from '../event-type'
import type { ChannelMessage, ChannelState, ConnectionStatus } from '../types'
import { channelName } from '../utils/channel-name'
import type { ChannelWhere } from '../utils/matches-where'
import { useChannelMessages } from './use-channel-messages'
import { useChannelState } from './use-channel-state'
import { useConnectionStatus } from './use-connection-status'
import { useRealtimeClient } from './use-realtime-client'

export interface UseWebsocketOptions<TData> {
  /** Called for every message, including ones that fall out of `messages`. */
  onMessage?: (message: ChannelMessage<TData>) => void
  /** How many recent messages `messages` keeps. Defaults to 50. */
  limit?: number
  /** Keep only messages whose data has these values, e.g. `{ task_id: id }`.
   *  Others are dropped before state, and `onMessage` does not see them. */
  where?: ChannelWhere
}

export interface UseWebsocketResult<TData, TSendData> {
  /** This event type's messages on the channel, oldest first. */
  messages: ChannelMessage<TData>[]
  lastMessage: ChannelMessage<TData> | null
  status: ConnectionStatus
  state: ChannelState
  /** Sends `data` as this hook's event type. Rejects with a `RealtimeError`; only `conv` channels accept client sends. */
  send: (data: TSendData) => Promise<void>
  clear: () => void
}

/**
 * Listen to one event type on one channel for as long as the component is mounted.
 *
 * Nothing is joined, and nothing sent, while `id` is empty: a page whose
 * project is still loading asks the server for no channel at all.
 *
 * `TData` is what the messages carry; `TSendData` is what `send` takes
 * and defaults to `TData`. Pass `never` for events only the server sends.
 */
export function useWebsocket<TData = unknown, TSendData = TData>(
  kind: ChannelKind,
  id: string | number,
  eventType: EventType,
  { onMessage, limit = 50, where }: UseWebsocketOptions<TData> = {},
): UseWebsocketResult<TData, TSendData> {
  const client = useRealtimeClient()
  const channel = channelName(kind, id)
  const enabled = id !== ''
  const { messages, clear } = useChannelMessages<TData>(channel, eventType, limit, onMessage, enabled, where)
  const status = useConnectionStatus()
  const state = useChannelState(channel)

  const send = useCallback(
    (data: TSendData) =>
      enabled
        ? client.send(channel, eventType, data)
        : Promise.reject(new RealtimeError('disconnected', 'No channel to send to yet.')),
    [client, channel, eventType, enabled],
  )

  return {
    messages,
    lastMessage: messages[messages.length - 1] ?? null,
    status,
    state,
    send,
    clear,
  }
}
