import { describe, expect, it } from 'vitest'
import { isTaskBlocked } from '../is-task-blocked'

describe('isTaskBlocked', () => {
  it('should count a sprint ticket in the Blocked status', () => {
    expect(isTaskBlocked({ status: 'blocked', blocked_reason: '' })).toBe(true)
  })

  it('should count a Flow ticket with a reason, whatever its stage', () => {
    expect(isTaskBlocked({ status: 'build', blocked_reason: 'Waiting on the API keys' })).toBe(true)
  })

  it('should not count a ticket with neither', () => {
    expect(isTaskBlocked({ status: 'build', blocked_reason: '' })).toBe(false)
  })
})
