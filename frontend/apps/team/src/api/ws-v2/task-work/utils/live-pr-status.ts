import type { PrStatus } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from '../types'
import { lastTaskEvent } from './last-task-event'
import { newer } from './newer'
import type { RunScope } from './run-scope'

/** The pull request: the newer of the page's copy and the last one the socket sent for it. */
export function livePrStatus(
  fetched: PrStatus | null,
  messages: readonly ChannelMessage<TaskLiveEvent>[],
  scope: RunScope,
): PrStatus | null {
  const socket = lastTaskEvent(messages, 'pull_request', scope)?.pull_request ?? null
  return socket ? newer(fetched, socket, (copy) => copy.checked_at) : fetched
}
