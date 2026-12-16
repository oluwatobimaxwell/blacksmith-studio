import { describe, expect, it } from 'vitest'
import type { Sprint } from '@blacksmith/api'
import {
  deriveSprintStage,
  describeSprintProgress,
  getSprintStatus,
  hasSprintStarted,
  type SprintStage,
} from '@/shared/utils'

function sprint(over: Partial<Sprint> = {}): Sprint {
  return {
    start_date: '2020-01-01',
    end_date: '2020-01-15',
    status: 'planned',
    is_overdue: false,
    ...over,
  } as Sprint
}

describe('deriveSprintStage', () => {
  it('should read a sprint nobody started as planned', () => {
    expect(deriveSprintStage(sprint({ status: 'planned' }))).toBe('planned')
  })

  it('should separate a running sprint from an overdue one', () => {
    expect(deriveSprintStage(sprint({ status: 'active' }))).toBe('running')
    expect(deriveSprintStage(sprint({ status: 'active', is_overdue: true }))).toBe('overdue')
  })

  it('should ignore overdue on a sprint that is already finished', () => {
    // `is_overdue` is computed from dates and keeps being true after
    // completion; the stage must not resurrect a closed sprint.
    expect(deriveSprintStage(sprint({ status: 'completed', is_overdue: true }))).toBe('finished')
  })

  it('should not treat a planned sprint as started', () => {
    expect(hasSprintStarted('planned')).toBe(false)
    expect(hasSprintStarted('archived')).toBe(false)
    expect(hasSprintStarted('running')).toBe(true)
    expect(hasSprintStarted('overdue')).toBe(true)
  })
})

describe('the page reads one lifecycle', () => {
  const cases: Array<[Partial<Sprint>, SprintStage]> = [
    [{ status: 'planned' }, 'planned'],
    [{ status: 'active' }, 'running'],
    [{ status: 'active', is_overdue: true }, 'overdue'],
    [{ status: 'completed' }, 'finished'],
    [{ status: 'archived' }, 'archived'],
  ]

  it.each(cases)('should agree on timing and status for %o', (over, stage) => {
    const s = sprint(over)
    const { timing, hasStarted } = describeSprintProgress(s)

    // The contradiction this refactor removes: a day count may only
    // appear on a sprint the status agrees has started.
    expect(deriveSprintStage(s)).toBe(stage)
    expect(timing.startsWith('Day ')).toBe(stage === 'running' || stage === 'overdue')
    expect(hasStarted).toBe(hasSprintStarted(stage))
    expect(getSprintStatus(s).label).toBeTruthy()
  })
})
