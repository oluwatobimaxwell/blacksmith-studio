import type { ProjectSession, TaskRun } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../../task-work'

/** Each chat's latest run the channel told of, by when the run began: a late word on an older run never covers a
 *  newer one. */
function latestRuns(messages: readonly ChannelMessage<TaskWorkEvent>[]): Map<string, TaskRun> {
  const latest = new Map<string, TaskRun>()
  for (const { data } of messages) {
    if (data?.action !== 'moved' || !data.session_id) continue
    const held = latest.get(data.session_id)
    if (!held || data.run.created_at >= held.created_at) latest.set(data.session_id, data.run)
  }
  return latest
}

/** The chats, each with its latest run as the channel last told it, else as they were read. */
export function liveSessionRuns(
  sessions: ProjectSession[],
  messages: readonly ChannelMessage<TaskWorkEvent>[],
): ProjectSession[] {
  const latest = latestRuns(messages)
  if (latest.size === 0) return sessions
  return sessions.map((session) => {
    const run = latest.get(session.id)
    if (!run) return session
    return {
      ...session,
      latest_run: { state: run.state, phase: run.phase, kind: run.kind, end_asked_at: run.end_asked_at },
    }
  })
}
