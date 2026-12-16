import { describe, expect, it } from 'vitest'
import { describeActivityGroup } from '../describe-activity-group'
import { groupActivity } from '../group-activity'
import { activity } from './fixtures'

function lineFor(...events: Parameters<typeof groupActivity>[0]): string {
  const [group] = groupActivity(events)
  return describeActivityGroup(group!)
}

describe('describeActivityGroup', () => {
  it('should say a single event the way the event says it', () => {
    expect(lineFor(activity(0, 'task_run_started', { task_code: 'TBOL-005' }))).toBe('started a run on TBOL-005')
  })

  it('should count runs started across several tasks', () => {
    expect(
      lineFor(
        activity(0, 'task_run_started', { task_code: 'TBOL-001' }),
        activity(1, 'task_run_started', { task_code: 'TBOL-002' }),
        activity(2, 'task_run_started', { task_code: 'TBOL-003' }),
      ),
    ).toBe('started 3 task runs')
  })

  it('should name the task when every run was on it', () => {
    expect(
      lineFor(
        activity(0, 'task_run_started', { task_code: 'TBOL-005' }),
        activity(1, 'task_run_started', { task_code: 'TBOL-005' }),
      ),
    ).toBe('started 2 runs on TBOL-005')
  })

  it('should say stopped runs were stopped', () => {
    expect(
      lineFor(
        activity(0, 'task_run_finished', { task_code: 'TBOL-001', payload: { state: 'cancelled' } }),
        activity(1, 'task_run_finished', { task_code: 'TBOL-002', payload: { state: 'cancelled' } }),
      ),
    ).toBe('stopped 2 task runs')
  })

  it('should count distinct tasks and keep the destination of a move', () => {
    expect(
      lineFor(
        activity(0, 'task_status_changed', { task_code: 'TBOL-001', payload: { to: 'done' } }),
        activity(1, 'task_status_changed', { task_code: 'TBOL-002', payload: { to: 'done' } }),
      ),
    ).toBe('moved 2 tasks to Done')
  })

  it('should read repeated edits to one task as one edit', () => {
    expect(
      lineFor(
        activity(0, 'task_updated', { task_code: 'TBOL-004' }),
        activity(1, 'task_updated', { task_code: 'TBOL-004' }),
        activity(2, 'task_updated', { task_code: 'TBOL-004' }),
      ),
    ).toBe('edited TBOL-004')
  })

  it('should add up batch counts', () => {
    expect(
      lineFor(
        activity(0, 'tasks_created', { payload: { count: 3 } }),
        activity(1, 'tasks_created', { payload: { count: 1 } }),
      ),
    ).toBe('planned 4 tasks')
  })

  it('should say a repeated sprint event once', () => {
    expect(lineFor(activity(0, 'brief_set'), activity(1, 'brief_set'))).toBe('wrote the sprint brief')
  })
})
