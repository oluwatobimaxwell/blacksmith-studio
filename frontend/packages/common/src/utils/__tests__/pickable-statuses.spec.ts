import { describe, expect, it } from 'vitest'
import { pickableStatuses } from '../task-meta'

describe('pickableStatuses', () => {
  it("should offer a Flow ticket Flow's stages, in the order work moves through them", () => {
    expect(pickableStatuses(true)).toEqual([
      'backlog',
      'plan',
      'specs',
      'build',
      'review',
      'test',
      'deploy',
      'done',
      'maintain',
      'cancelled',
    ])
  })

  it("should offer a sprint ticket the sprint's statuses, none of Flow's", () => {
    expect(pickableStatuses(false)).toContain('in_review')
    expect(pickableStatuses(false)).not.toContain('build')
  })
})
