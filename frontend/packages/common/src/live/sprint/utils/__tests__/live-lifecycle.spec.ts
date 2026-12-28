import { describe, expect, it } from 'vitest'
import type { FlowActionRun } from '@blacksmith/api'
import { liveLifecycle } from '../live-lifecycle'

const run = (id: string, status: FlowActionRun['status'], at: string, chat: string | null = null) =>
  ({ id, status, created_at: at, chat_id: chat }) as FlowActionRun

describe('liveLifecycle', () => {
  it('should add the runs a step queued and move each on as it runs', () => {
    const queued = run('a', 'queued', '2026-12-25T10:00:00Z')
    const events = [
      { action: 'flow_step', task_id: 't', runs: [queued] },
      { action: 'flow_action', task_id: 't', run: { ...queued, status: 'running' } },
      { action: 'flow_action', task_id: 't', run: { ...queued, status: 'not_built' } },
    ] as Parameters<typeof liveLifecycle>[1]

    expect(liveLifecycle([], events).map((each) => each.status)).toEqual(['not_built'])
  })

  it('should never move a run back for an event that arrived late', () => {
    const done = run('a', 'done', '2026-12-25T10:00:00Z')
    const late = [{ action: 'flow_action', task_id: 't', run: { ...done, status: 'running' } }] as Parameters<
      typeof liveLifecycle
    >[1]

    expect(liveLifecycle([done], late)[0]?.status).toBe('done')
  })

  it('should keep the chat link the fetch gave and order the runs oldest first', () => {
    const mine = run('b', 'running', '2026-12-25T10:05:00Z', 'chat-1')
    const first = run('a', 'done', '2026-12-25T10:00:00Z')
    const events = [
      { action: 'flow_action', task_id: 't', run: { ...mine, status: 'done', chat_id: null } },
    ] as Parameters<typeof liveLifecycle>[1]

    const runs = liveLifecycle([mine, first], events)

    expect(runs.map((each) => each.id)).toEqual(['a', 'b'])
    expect(runs[1]).toMatchObject({ status: 'done', chat_id: 'chat-1' })
  })
})
