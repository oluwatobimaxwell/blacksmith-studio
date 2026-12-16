import { describe, expect, it } from 'vitest'
import type { Sprint } from '@blacksmith/api'
import { describeSprintProgress } from '../describe-sprint-progress'

function sprint(over: Partial<Sprint>): Sprint {
  return {
    start_date: '2020-01-01',
    end_date: '2020-01-15',
    status: 'planned',
    is_overdue: false,
    ...over,
  } as Sprint
}

describe('describeSprintProgress', () => {
  it('should never count days on a sprint nobody has started', () => {
    // The bug this fixes: the day counter came off `start_date`, so a
    // planned sprint whose start date had arrived read "Day 1 of 15"
    // beside a "Planned" badge — the dates saying it had begun and the
    // state machine saying it had not.
    const read = describeSprintProgress(sprint({ status: 'planned' }))

    expect(read.timing).not.toMatch(/^Day /)
    expect(read.timing).toBe('Not started · 15 days')
    expect(read.hasStarted).toBe(false)
    expect(read.percent).toBe(0)
  })

  it('should count days once the sprint is actually running', () => {
    const read = describeSprintProgress(sprint({ status: 'active' }))

    expect(read.timing).toMatch(/^Day \d+ of 15$/)
    expect(read.hasStarted).toBe(true)
  })

  it('should report a finished sprint by its length, not its day', () => {
    const read = describeSprintProgress(sprint({ status: 'completed' }))

    expect(read.timing).toBe('Finished · 15 days')
    expect(read.percent).toBe(100)
  })

  it('should hide the rail for a planned sprint', () => {
    // An empty track under a sprint nobody has begun is a progress bar
    // reporting that no progress was made.
    expect(describeSprintProgress(sprint({ status: 'planned' })).hasStarted).toBe(false)
  })
})
