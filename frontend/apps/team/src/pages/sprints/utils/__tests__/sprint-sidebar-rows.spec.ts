import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Sprint, StudioDraftRow } from '@blacksmith/api'
import { sprintCode } from '@blacksmith/common'
import { draftRow, sprintRow } from '../sprint-sidebar-rows'

const sprint = (over: Partial<Sprint>): Sprint =>
  ({
    id: 's1',
    number: 1,
    name: 'Payments',
    start_date: '2026-11-16',
    end_date: '2026-11-30',
    status: 'active',
    is_overdue: false,
    health: 'at_risk',
    task_counts: { total: 16, cancelled: 0, completed: 14 },
    ...over,
  }) as unknown as Sprint

describe('sprint sidebar rows', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-24T12:00:00'))
  })
  afterEach(() => vi.useRealTimers())

  it('should write a sprint code with two digits', () => {
    expect(sprintCode(3)).toBe('S03')
    expect(sprintCode(12)).toBe('S12')
  })

  it('should show the running sprint with its day, how much is done, and its status at the end', () => {
    const row = sprintRow(sprint({}), '/sprints/s1', true)

    expect(row).toMatchObject({
      key: 's1',
      to: '/sprints/s1',
      label: 'Payments',
      code: 'S01',
      isActive: true,
      meta: 'Day 9 of 15 · 14 of 16 done',
    })
    expect(row.hint).toEqual({ dot: 'warning', label: 'At risk' })
  })

  it('should show an upcoming sprint by when it starts and what it plans, and a past one by what it did', () => {
    expect(
      sprintRow(sprint({ status: 'planned', start_date: '2026-12-01', end_date: '2026-12-15' }), '/s', false),
    ).toMatchObject({ meta: 'Starts Dec 1 · 16 tasks', hint: undefined })
    expect(sprintRow(sprint({ status: 'completed' }), '/s', false).meta).toMatch(/^14 of 16 done · /)
  })

  it('should show a draft as still being planned with its tasks, named even before it has a name', () => {
    const draft = { id: 'd1', number: 4, name: '', task_count: 5 } as StudioDraftRow

    expect(draftRow(draft, '/sprint-studio/d1')).toMatchObject({
      label: 'Untitled sprint',
      code: 'S04',
      meta: 'Planning · 5 tasks',
    })
  })
})
