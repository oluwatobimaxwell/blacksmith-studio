import { describe, expect, it } from 'vitest'
import { agentSummary } from '../agent/agent-summary'

describe('agentSummary', () => {
  it('should say what the agent added and what it changed', () => {
    const write = 1
    expect(agentSummary('Agent', { a: { kind: 'added', write }, b: { kind: 'added', write } })).toBe(
      'Agent added 2 items',
    )
    expect(agentSummary('Agent', { a: { kind: 'changed', write } })).toBe('Agent updated 1 item')
    expect(agentSummary('Agent', { a: { kind: 'added', write }, b: { kind: 'changed', write } })).toBe(
      'Agent added 1 item and updated 1',
    )
  })

  it('should say nothing when the agent touched nothing', () => {
    expect(agentSummary('Agent', {})).toBeNull()
  })
})
