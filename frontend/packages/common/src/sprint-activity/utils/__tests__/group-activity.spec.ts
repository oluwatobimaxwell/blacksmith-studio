import { describe, expect, it } from 'vitest'
import { groupActivity } from '../group-activity'
import { activity } from './fixtures'

const sizes = (groups: ReturnType<typeof groupActivity>) => groups.map((group) => group.events.length)

describe('groupActivity', () => {
  it('should fold the same actor doing the same thing within ten minutes', () => {
    const groups = groupActivity([
      activity(0, 'task_run_started', { task_code: 'TBOL-001' }),
      activity(3, 'task_run_started', { task_code: 'TBOL-002' }),
      activity(9, 'task_run_started', { task_code: 'TBOL-003' }),
    ])

    expect(sizes(groups)).toEqual([3])
    expect(groups[0]?.latest.task_code).toBe('TBOL-001')
  })

  it('should start a new line once the burst is more than ten minutes old', () => {
    const groups = groupActivity([
      activity(0, 'task_run_started'),
      activity(8, 'task_run_started'),
      activity(12, 'task_run_started'),
    ])

    expect(sizes(groups)).toEqual([2, 1])
  })

  it('should keep different actors apart', () => {
    const groups = groupActivity([
      activity(0, 'task_run_started'),
      activity(1, 'task_run_started', { actor: { id: 'tunde', name: 'Tunde' } }),
    ])

    expect(sizes(groups)).toEqual([1, 1])
  })

  it('should only fold events that sit next to each other', () => {
    const groups = groupActivity([
      activity(0, 'task_run_started'),
      activity(1, 'task_updated'),
      activity(2, 'task_run_started'),
    ])

    expect(sizes(groups)).toEqual([1, 1, 1])
  })

  it('should keep moves to different lanes apart', () => {
    const groups = groupActivity([
      activity(0, 'task_status_changed', { payload: { to: 'done' } }),
      activity(1, 'task_status_changed', { payload: { to: 'blocked' } }),
    ])

    expect(sizes(groups)).toEqual([1, 1])
  })

  it('should keep a pick-up apart from a drop', () => {
    const groups = groupActivity([
      activity(0, 'task_assigned', { payload: { cleared: true } }),
      activity(1, 'task_assigned', { payload: {} }),
    ])

    expect(sizes(groups)).toEqual([1, 1])
  })
})
