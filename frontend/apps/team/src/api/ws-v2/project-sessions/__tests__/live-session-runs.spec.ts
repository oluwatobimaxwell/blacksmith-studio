import { describe, expect, it } from 'vitest'
import type { ProjectSession, TaskRun } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../../task-work'
import { liveSessionRuns } from '../utils/live-session-runs'

const chat = (id: string, state: TaskRun['state'] | null = null) =>
  ({
    id,
    latest_run: state && { state, phase: 'ready', kind: 'session', end_asked_at: null },
  }) as unknown as ProjectSession
const moved = (session_id: string, state: TaskRun['state'], phase: string, created_at: string) =>
  ({
    data: {
      action: 'moved',
      task_id: null,
      session_id,
      run: { state, phase, kind: 'session', end_asked_at: null, created_at },
    },
  }) as unknown as ChannelMessage<TaskWorkEvent>

describe('liveSessionRuns', () => {
  it("should take each chat's latest run from the channel's word on its newest run", () => {
    const chats = [chat('a', 'succeeded'), chat('b', 'failed')]

    const live = liveSessionRuns(chats, [
      moved('a', 'running', 'replying', '2026-12-06T10:00:00Z'),
      moved('a', 'succeeded', 'done', '2026-12-06T09:00:00Z'),
    ])

    expect(live[0]?.latest_run).toMatchObject({ state: 'running', phase: 'replying' })
    expect(live[1]).toBe(chats[1])
  })

  it('should keep the chats as read while the channel has said nothing', () => {
    const chats = [chat('a', 'running')]

    expect(liveSessionRuns(chats, [])).toBe(chats)
  })
})
