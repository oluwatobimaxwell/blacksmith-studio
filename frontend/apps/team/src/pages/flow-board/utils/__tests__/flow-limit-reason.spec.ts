import { describe, expect, it } from 'vitest'
import { flowLimitReason } from '../flow-limit-reason'
import { limit } from './flow-board-fixtures'

describe('flowLimitReason', () => {
  it("should say a team's limit comes from its people", () => {
    expect(flowLimitReason(limit())).toBe('2 people, 2 each.')
  })

  it('should say a fixed limit was set in the settings', () => {
    expect(flowLimitReason(limit({ fixed: true, wanted: 3 }))).toBe("Fixed at 3 in the project's settings.")
  })

  it("should say when Build is held to the workspace's sandboxes", () => {
    expect(flowLimitReason(limit({ sandboxes: 3, limit: 3 }))).toBe(
      '2 people, 2 each. Held to 3, the agent computers this workspace may run at once.',
    )
  })
})
