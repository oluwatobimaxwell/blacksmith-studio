import { describe, expect, it } from 'vitest'
import { flowLimitHelper } from '../flow-limit-helper'

const limit = { limit: 4, people: 2, per_person: 2, wanted: 4, sandboxes: null, fixed: false }

describe('flowLimitHelper', () => {
  it("should say what the team's own limit is", () => {
    expect(flowLimitHelper(limit)).toBe('Left empty, it is 4: 2 people, 2 each.')
  })

  it("should say Build is held to the workspace's sandboxes", () => {
    expect(flowLimitHelper({ ...limit, sandboxes: 3 })).toBe(
      'Left empty, it is 4: 2 people, 2 each. Never more than 3, the sandboxes this workspace may run at once.',
    )
  })

  it('should say the team sets it before the board is read', () => {
    expect(flowLimitHelper(undefined)).toBe('Left empty, the team sets it.')
  })
})
