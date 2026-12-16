import type { ChannelMessage } from '@blacksmith/common/realtime'
import { toActiveRuns, type ActiveRun, type ActiveRunsSnapshot } from '@blacksmith/common/queries/tasks'
import type { TaskLiveEvent } from '../types'
import { newer } from './newer'

/** Who is working: the newer of the page's snapshot and the last one the socket sent. */
export function liveActiveRuns(
  fetched: ActiveRunsSnapshot | undefined,
  messages: readonly ChannelMessage<TaskLiveEvent>[],
): ActiveRun[] {
  const sent = [...messages].reverse().find(({ data }) => data.action === 'working')
  const socket = sent?.data.action === 'working' ? toActiveRuns(sent.data) : undefined
  return (socket ? newer(fetched, socket, (copy) => copy.at) : fetched)?.runs ?? []
}
