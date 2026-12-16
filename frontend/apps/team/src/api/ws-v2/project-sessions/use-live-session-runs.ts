import { useMemo } from 'react'
import type { ProjectSession } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../task-work'
import { liveSessionRuns } from './utils/live-session-runs'

/** Enough for every chat's latest run moves while the list is open. */
const HISTORY = 200

/** The chats, each with where its latest run stands kept current by the project's channel. */
export function useLiveSessionRuns(projectId: string, sessions: ProjectSession[]): ProjectSession[] {
  const { messages } = useWebsocket<TaskWorkEvent, never>(ChannelKind.Project, projectId, EventType.TaskWork, {
    limit: HISTORY,
  })
  return useMemo(() => liveSessionRuns(sessions, messages), [sessions, messages])
}
