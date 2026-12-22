import { describe, expect, it } from 'vitest'
import type { Actor, SprintTaskCounts, Task } from '@blacksmith/api'
import { needsAttention, sprintBurnup, statusBreakdown } from '@/shared/utils'
import { sprintWorkload } from '../sprint-workload'

const NOW = new Date('2026-11-25T12:00:00')

function task(over: Partial<Task> = {}): Task {
  return {
    id: Math.random().toString(36).slice(2),
    code: 'S2-001',
    title: 'A task',
    status: 'todo',
    due_date: null,
    completed_at: null,
    latest_review_result: null,
    assignee: null,
    teammate: null,
    ...over,
  } as Task
}

const actor = (id: string, name: string) => ({ id, name, avatar_url: '' }) as Actor

describe('sprintBurnup', () => {
  it('should count work done by each day and stop the line at today', () => {
    const burnup = sprintBurnup(
      [
        task({ status: 'done', completed_at: '2026-11-23T10:00:00' }),
        task({ status: 'done', completed_at: '2026-11-24T10:00:00' }),
        task(),
        task({ status: 'cancelled' }),
      ],
      '2026-11-23',
      '2026-11-27',
      NOW,
    )

    expect(burnup.scope).toBe(3)
    expect(burnup.days).toHaveLength(5)
    expect(burnup.done).toEqual([1, 2, 2, null, null])
    expect(burnup.ideal[0]).toBe(0)
    expect(burnup.ideal[4]).toBe(3)
  })
})

describe('needsAttention', () => {
  it('should list blocked, overdue and sent-back work before what is merely due soon', () => {
    const items = needsAttention(
      [
        task({ code: 'SOON', due_date: '2026-11-26' }),
        task({ code: 'BLOCKED', status: 'blocked' }),
        task({ code: 'LATE', due_date: '2026-11-23' }),
        task({ code: 'BACK', latest_review_result: 'changes_requested' }),
        task({ code: 'DONE', status: 'done', due_date: '2026-11-20' }),
        task({ code: 'FINE' }),
      ],
      NOW,
    )

    expect(items.map((item) => item.task.code)).toEqual(['BLOCKED', 'LATE', 'BACK', 'SOON'])
    expect(items.find((item) => item.task.code === 'LATE')?.reason).toBe('Overdue by 2d')
    expect(items.find((item) => item.task.code === 'SOON')?.reason).toBe('Due in 1d')
  })
})

describe('sprintWorkload', () => {
  it('should count each owner and teammate once per task, busiest first', () => {
    const ada = actor('1', 'Ada')
    const max = actor('max', 'Max')
    const rows = sprintWorkload([
      task({ assignee: ada, teammate: max }),
      task({ assignee: ada }),
      task({ assignee: ada, status: 'done' }),
      task({ teammate: max, status: 'cancelled' }),
    ])

    expect(rows.map((row) => [row.actor.name, row.open, row.done])).toEqual([
      ['Ada', 2, 1],
      ['Max', 1, 0],
    ])
  })
})

describe('statusBreakdown', () => {
  it('should fold drafts into to do and the checks after review into testing', () => {
    const counts = {
      total: 9,
      draft: 1,
      todo: 2,
      in_progress: 1,
      in_review: 1,
      walkthrough: 0,
      qa: 1,
      design_review: 1,
      backlog: 0,
      plan: 0,
      design: 0,
      build: 0,
      test: 0,
      deploy: 0,
      maintain: 0,
      blocked: 0,
      completed: 1,
      cancelled: 1,
    } as SprintTaskCounts

    const values = Object.fromEntries(statusBreakdown(counts).map((share) => [share.id, share.value]))

    expect(values).toEqual({ todo: 3, in_progress: 1, in_review: 1, testing: 2, blocked: 0, done: 1 })
  })
})
