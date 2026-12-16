import { describe, expect, it } from 'vitest'
import { agentMarkSrc } from '../agent-mark-src'

describe('agentMarkSrc', () => {
  it("should swap the agent's mark for its animated one while animated", () => {
    expect(agentMarkSrc('/agent-mark.svg', true)).toBe('/agent-mark-animated.svg')
  })

  it("should keep the agent's still mark when not animated", () => {
    expect(agentMarkSrc('/agent-mark.svg', false)).toBe('/agent-mark.svg')
  })

  it("should leave anyone else's picture as it is", () => {
    expect(agentMarkSrc('/people/ada.png', true)).toBe('/people/ada.png')
  })
})
