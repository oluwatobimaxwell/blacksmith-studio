import type { ChannelMessage } from '../types'

/** The data of every message that `matches`, oldest first. */
export function allMatching<TData, TMatch extends TData>(
  messages: readonly ChannelMessage<TData>[],
  matches: (data: TData) => data is TMatch,
): TMatch[] {
  return messages.flatMap((message) => (message.data !== undefined && matches(message.data) ? [message.data] : []))
}
