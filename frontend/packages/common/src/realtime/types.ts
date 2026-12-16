import type { EventType } from './event-type'

/** `connecting` covers reconnects too; `unauthenticated` waits for a fresh token. */
export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'unauthenticated' | 'closed'

/** `denied` is the server's "not found": the channel is missing or not yours. */
export type ChannelState = 'idle' | 'joining' | 'joined' | 'denied'

export interface ChannelMessage<TData = unknown> {
  channel: string
  event: EventType
  /** What happened, as the server describes it. Not validated: parse it where the shape matters. */
  data: TData
  /** `null` when the server sent it, otherwise the sending user's id. */
  sender: number | null
}

export type MessageListener = (message: ChannelMessage) => void
