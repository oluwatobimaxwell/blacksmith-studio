import { describe, expect, it } from 'vitest'
import type { Sprint } from '@blacksmith/api'
import { sprintHeadline } from '../sprint-headline'

const NOW = new Date('2026-11-23T12:00:00')
const sprint = (over: Partial<Sprint>): Sprint =>
  ({
    start_date: '2026-11-23',
    end_date: '2026-12-07',
    status: 'active',
    is_overdue: false,
    task_counts: { total: 3, cancelled: 1, completed: 1 },
    ...over,
  }) as unknown as Sprint

describe('sprintHeadline', () => {
  it('should weigh the tasks done against the days left while the sprint runs', () => {
    expect(sprintHeadline(sprint({}), NOW)).toBe('1 of 2 tasks done, 14 days to go')
  })

  it('should say what is planned before it starts, and what was done once it is over', () => {
    expect(sprintHeadline(sprint({ status: 'planned' }), NOW)).toBe('2 tasks planned over 15 days')
    expect(sprintHeadline(sprint({ status: 'completed' }), NOW)).toBe('1 of 2 tasks done')
  })

  it('should say a sprint past its end date is', () => {
    expect(sprintHeadline(sprint({ is_overdue: true }), NOW)).toBe('1 of 2 tasks done, past its end date')
  })
})
