import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskTypingEvent } from '../types'
import { inScope, type RunScope } from './run-scope'

/** What each of a chat's runs is writing right now, by run id. A run that finished its paragraph has no entry. */
export function liveTyping(
  messages: readonly ChannelMessage<TaskTypingEvent>[],
  scope: RunScope,
): Record<string, string> {
  const byRun: Record<string, string> = {}
  for (const { data } of messages) {
    if (!inScope(data, scope)) continue
    if (data.text) byRun[data.run_id] = data.text
    else delete byRun[data.run_id]
  }
  return byRun
}
