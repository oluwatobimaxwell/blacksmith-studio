import type { BranchSync } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from '../types'
import { lastTaskEvent } from './last-task-event'
import type { RunScope } from './run-scope'

/** The machine against GitHub: the last reading the socket sent for it, else the page's copy. A reading is only ever
 *  sent once it is newer than what a page could have fetched before it. */
export function liveBranchSync(
  fetched: BranchSync | null,
  messages: readonly ChannelMessage<TaskLiveEvent>[],
  scope: RunScope,
): BranchSync | null {
  return lastTaskEvent(messages, 'branch_sync', scope)?.sync ?? fetched
}
