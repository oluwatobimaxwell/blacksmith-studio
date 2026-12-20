import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from '../types'
import { inScope, type RunScope } from './run-scope'

export type ChatEvent<A extends TaskLiveEvent['action']> = Extract<TaskLiveEvent, { action: A }>

/** The last message of one kind the project's channel sent for the ticket's or the chat's work, or null; the last
 *  one `matches` too, when given. */
export function lastTaskEvent<A extends TaskLiveEvent['action']>(
  messages: readonly ChannelMessage<TaskLiveEvent>[],
  action: A,
  scope: RunScope,
  matches?: (event: ChatEvent<A>) => boolean,
): ChatEvent<A> | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const data = messages[i]?.data
    if (data && data.action === action && inScope(data, scope) && (!matches || matches(data as ChatEvent<A>)))
      return data as ChatEvent<A>
  }
  return null
}
