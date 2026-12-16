import { describe, expect, it } from 'vitest'
import { describeActivityEvent } from '../describe-activity'

describe('describeActivityEvent', () => {
  it('should name the task when the row has one', () => {
    expect(describeActivityEvent({ action: 'task_created', task_code: 'REV-002' })).toBe('added REV-002')
  })

  it('should fall back to "a task" on a row with no code', () => {
    expect(describeActivityEvent({ action: 'task_created' })).toBe('added a task')
  })

  it('should name the destination of a status move', () => {
    expect(
      describeActivityEvent({
        action: 'task_status_changed',
        task_code: 'REV-002',
        payload: { to: 'in_review' },
      }),
    ).toBe('moved REV-002 to In review')
  })

  it('should name the sprint a ticket moved to, or say another for a move that did not record it', () => {
    expect(
      describeActivityEvent({
        action: 'task_carried_over',
        task_code: 'REV-002',
        payload: { to_sprint_name: 'Sprint 4' },
      }),
    ).toBe('moved REV-002 to Sprint 4')
    expect(describeActivityEvent({ action: 'task_carried_over', task_code: 'REV-002' })).toBe(
      'moved REV-002 to another sprint',
    )
  })

  it('should read status labels from the shared status table', () => {
    // Not a local copy — the board columns and the status badges read
    // the same one, so a new status can never be spelled two ways.
    expect(
      describeActivityEvent({
        action: 'task_status_changed',
        task_code: 'REV-001',
        payload: { to: 'done' },
      }),
    ).toContain('Done')
  })

  it('should tell an un-assignment from a pick-up', () => {
    // `payload.cleared` is the only thing separating them. Without it,
    // dropping a task rendered as "picked up REV-003".
    expect(
      describeActivityEvent({
        action: 'task_assigned',
        task_code: 'REV-003',
        payload: { cleared: true },
      }),
    ).toBe('unassigned REV-003')

    expect(
      describeActivityEvent({
        action: 'task_assigned',
        task_code: 'REV-003',
        payload: {},
      }),
    ).toBe('picked up REV-003')
  })

  it('should count a batch draft from the count the backend stores', () => {
    expect(
      describeActivityEvent({
        action: 'tasks_drafted',
        payload: { count: 3, tasks: [] },
      }),
    ).toBe('drafted 3 tasks')
  })

  it('should count planned tasks from the tasks when there is no count', () => {
    expect(
      describeActivityEvent({
        action: 'tasks_created',
        payload: { tasks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] },
      }),
    ).toBe('planned 4 tasks')
  })

  it('should say one task, not one tasks', () => {
    expect(describeActivityEvent({ action: 'tasks_created', payload: { count: 1, tasks: [] } })).toBe('planned 1 task')
  })

  it('should name the task a run was started on', () => {
    expect(
      describeActivityEvent({ action: 'task_run_started', task_code: 'TBOL-005', payload: { agent_slug: 'tunde' } }),
    ).toBe('started a run on TBOL-005')
  })

  it('should name the task a run finished on', () => {
    expect(
      describeActivityEvent({ action: 'task_run_finished', task_code: 'TBOL-005', payload: { state: 'succeeded' } }),
    ).toBe('finished the run on TBOL-005')
  })

  it('should say a run that was stopped was stopped', () => {
    expect(
      describeActivityEvent({ action: 'task_run_finished', task_code: 'TBOL-005', payload: { state: 'cancelled' } }),
    ).toBe('stopped the run on TBOL-005')
  })

  it('should say sprint-level events without a task', () => {
    expect(describeActivityEvent({ action: 'sprint_started' })).toBe('started the sprint')
  })

  it('should degrade an unknown action to readable words', () => {
    expect(describeActivityEvent({ action: 'some_new_action' })).toBe('some new action')
  })
})
