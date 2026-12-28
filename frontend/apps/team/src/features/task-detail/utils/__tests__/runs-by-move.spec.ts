import { describe, expect, it } from 'vitest'
import type { FlowActionRun, TaskActivityEvent } from '@blacksmith/api'
import { runsByMove } from '../runs-by-move'

const move = (id: string, from: string, to: string, at: string) =>
  ({ id, action: 'task_status_changed', payload: { from, to }, created_at: at }) as unknown as TaskActivityEvent
const run = (id: string, from: string, to: string, at: string) =>
  ({ id, from_status: from, to_status: to, created_at: at }) as unknown as FlowActionRun

describe('runsByMove', () => {
  it('should put each run under the latest move between the same stages before it', () => {
    const events = [
      move('m1', 'backlog', 'plan', '2026-12-25T10:00:00Z'),
      move('m2', 'plan', 'specs', '2026-12-25T11:00:00Z'),
      move('m3', 'backlog', 'plan', '2026-12-25T12:00:00Z'),
    ]
    const runs = [
      run('r1', 'backlog', 'plan', '2026-12-25T10:00:01Z'),
      run('r2', 'plan', 'specs', '2026-12-25T11:00:00Z'),
      run('r3', 'backlog', 'plan', '2026-12-25T12:30:00Z'),
    ]

    const byMove = runsByMove(events, runs)

    expect([byMove.get('m1'), byMove.get('m2'), byMove.get('m3')].map((list) => list?.map((r) => r.id))).toEqual([
      ['r1'],
      ['r2'],
      ['r3'],
    ])
  })

  it('should leave out a run whose move is not on the page', () => {
    const byMove = runsByMove(
      [move('m1', 'plan', 'specs', '2026-12-25T10:00:00Z')],
      [run('r1', 'backlog', 'plan', '2026-12-25T09:00:00Z')],
    )

    expect(byMove.size).toBe(0)
  })
})
