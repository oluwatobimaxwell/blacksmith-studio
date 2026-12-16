import { describe, expect, it } from 'vitest'
import type { Sprint } from '@blacksmith/api'
import { canCompleteSprint } from '../can-complete-sprint'

function sprint(status: Sprint['status'], counts: { total: number; completed: number; cancelled: number }): Sprint {
  return { id: 's1', status, task_counts: counts } as unknown as Sprint
}

describe('canCompleteSprint', () => {
  it('should open the gate once every task is closed', () => {
    expect(canCompleteSprint(sprint('active', { total: 3, completed: 3, cancelled: 0 }))).toBe(true)
  })

  it('should hold the gate while work is still open', () => {
    expect(canCompleteSprint(sprint('active', { total: 3, completed: 2, cancelled: 0 }))).toBe(false)
  })

  it('should count cancelled work as closed', () => {
    // The server's `complete-when-ready` gate does. Counting against
    // raw `total` instead would put the sprint permanently out of
    // reach the moment anything on it is cancelled.
    expect(canCompleteSprint(sprint('active', { total: 3, completed: 2, cancelled: 1 }))).toBe(true)
  })

  it('should not call an empty sprint finished', () => {
    // Nothing was done, so there is nothing to wrap up.
    expect(canCompleteSprint(sprint('active', { total: 0, completed: 0, cancelled: 0 }))).toBe(false)
  })

  it('should not call a sprint of nothing but cancelled work finished', () => {
    expect(canCompleteSprint(sprint('active', { total: 2, completed: 0, cancelled: 2 }))).toBe(false)
  })

  it('should refuse a sprint that has not started', () => {
    expect(canCompleteSprint(sprint('planned', { total: 2, completed: 2, cancelled: 0 }))).toBe(false)
  })

  it('should refuse a sprint that is already closed', () => {
    expect(canCompleteSprint(sprint('completed', { total: 2, completed: 2, cancelled: 0 }))).toBe(false)
  })

  it('should refuse before the sprint has loaded', () => {
    expect(canCompleteSprint(undefined)).toBe(false)
  })
})
