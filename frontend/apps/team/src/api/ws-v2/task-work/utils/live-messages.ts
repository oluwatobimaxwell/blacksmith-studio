import type { TaskMessage } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../types'
import { inScope, type RunScope } from './run-scope'

/**
 * A chat's messages to its agents, oldest first: the database's, with
 * every one the socket has announced since. A later announcement of the
 * same message is its newer state: delivered, say.
 */
export function liveMessages(
  events: readonly ChannelMessage<TaskWorkEvent>[],
  scope: RunScope,
  dbMessages: readonly TaskMessage[],
): TaskMessage[] {
  const byId = new Map(dbMessages.map((message) => [message.id, message]))
  for (const { data } of events) {
    if (data.action !== 'message' || !inScope(data, scope)) continue
    const held = byId.get(data.message.id)
    if (!held || !held.delivered_at || data.message.delivered_at) byId.set(data.message.id, data.message)
  }
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at))
}
