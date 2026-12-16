import type { QueryKey } from '@tanstack/react-query'
import { useMe } from '../hooks/use-me'
import { ChannelKind, type ChannelWhere, type EventType } from '../realtime'
import { useReadAgainOn } from './use-read-again-on'

/** `useReadAgainOn` the signed-in person's own channel. */
export function useReadAgainOnMine(eventType: EventType, queryKey: QueryKey, where?: ChannelWhere) {
  const { data: me } = useMe()
  useReadAgainOn(ChannelKind.User, me?.id ?? '', eventType, queryKey, where)
}
