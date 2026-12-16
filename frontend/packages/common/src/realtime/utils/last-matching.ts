import type { ChannelMessage } from '../types'

/** The data of the newest message that `matches`, or undefined when none does. */
export function lastMatching<TData, TMatch extends TData>(
  messages: readonly ChannelMessage<TData>[],
  matches: (data: TData) => data is TMatch,
): TMatch | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const data = messages[index]?.data
    if (data !== undefined && matches(data)) return data
  }
  return undefined
}
