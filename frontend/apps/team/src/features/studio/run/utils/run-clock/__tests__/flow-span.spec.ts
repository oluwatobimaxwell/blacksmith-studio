import { describe, expect, it } from 'vitest'
import type { TaskRun } from '@blacksmith/api'
import { flowSpan } from '../flow-span'

const run = (kind: string, state: string, started_at: string, ended_at: string | null = null) =>
  ({ kind, state, started_at, ended_at, created_at: started_at }) as unknown as TaskRun

describe('flowSpan', () => {
  it('should run over the steps that followed one another, back from the latest', () => {
    const runs = [
      run('implement', 'failed', '2026-09-24T08:00:00Z', '2026-09-24T08:05:00Z'),
      run('implement', 'succeeded', '2026-09-24T09:00:00Z', '2026-09-24T09:10:00Z'),
      run('review', 'succeeded', '2026-09-24T09:11:00Z', '2026-09-24T09:20:00Z'),
      run('fixes', 'succeeded', '2026-09-24T09:21:00Z', '2026-09-24T09:30:00Z'),
    ]

    expect(flowSpan(runs)).toEqual({
      startedAt: '2026-09-24T09:00:00Z',
      endedAt: '2026-09-24T09:30:00Z',
      isLive: false,
    })
  })

  it('should have no end while any step is still going', () => {
    const runs = [
      run('implement', 'succeeded', '2026-09-24T09:00:00Z', '2026-09-24T09:10:00Z'),
      run('review', 'running', '2026-09-24T09:11:00Z'),
    ]

    expect(flowSpan(runs)).toEqual({ startedAt: '2026-09-24T09:00:00Z', endedAt: null, isLive: true })
  })

  it('should say nothing before any work', () => {
    expect(flowSpan([])).toEqual({ startedAt: null, endedAt: null, isLive: false })
  })

  it('should start again after the ticket waited on its owner', () => {
    const runs = [
      run('implement', 'succeeded', '2026-09-24T09:00:00Z', '2026-09-24T09:10:00Z'),
      run('qa', 'succeeded', '2026-09-24T09:11:00Z', '2026-09-24T09:15:00Z'),
      // Hours later, the owner sent it back: a new stretch.
      run('fixes', 'running', '2026-09-24T15:55:00Z'),
    ]

    expect(flowSpan(runs)).toEqual({ startedAt: '2026-09-24T15:55:00Z', endedAt: null, isLive: true })
  })
})
