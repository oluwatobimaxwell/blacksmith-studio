import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useChannelEvent, type ChannelKind, type ChannelWhere, type EventType } from '../realtime'

/** Reads a query again each time the channel says what it holds changed, and after the channel is joined again: for
 *  an answer the server works out, such as a count, that a message can only say has moved. `where` matches a
 *  message's fields; `when` keeps only the messages that move the answer, such as a deploy that ended. */
export function useReadAgainOn<TData = unknown>(
  kind: ChannelKind,
  id: string | number,
  eventType: EventType,
  queryKey: QueryKey,
  where?: ChannelWhere,
  when?: (message: TData) => boolean,
) {
  const queryClient = useQueryClient()
  // Several readers of one query each hear the message: the first read stands rather than being restarted by the rest.
  const readAgain = () => void queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false })
  const onMessage = (message: TData) => {
    if (!when || when(message)) readAgain()
  }
  useChannelEvent<TData>(kind, id, eventType, { onMessage, onRejoin: readAgain, where })
}
