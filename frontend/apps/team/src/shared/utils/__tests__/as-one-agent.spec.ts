import { describe, expect, it } from 'vitest'
import { asOneAgent } from '../as-one-agent'

describe('asOneAgent', () => {
  it('should show every agent in a payload as the one agent, at any depth', () => {
    const payload = {
      results: [{ id: 't1', agent: { slug: 'ravi', name: 'Ravi', role: 'Senior Frontend', avatar_url: '/ravi.png' } }],
    }

    asOneAgent(payload)

    expect(payload).toEqual({
      results: [{ id: 't1', agent: { slug: 'ravi', name: 'Agent', role: '', avatar_url: '/agent-mark.svg' } }],
    })
  })

  it('should show an actor named by an agent id as the one agent', () => {
    const payload = { id: 'agent:tunde', name: 'Tunde', initials: 'T', avatar_url: '/tunde.png' }

    asOneAgent(payload)

    expect(payload).toEqual({ id: 'agent:tunde', name: 'Agent', initials: 'A', avatar_url: '/agent-mark.svg' })
  })

  it('should leave people and anything that is not an agent as it was', () => {
    const payload = { user: { slug: 'tobi', name: 'Tobi', avatar_url: '/tobi.png' }, title: 'Maya' }

    asOneAgent(payload)

    expect(payload).toEqual({ user: { slug: 'tobi', name: 'Tobi', avatar_url: '/tobi.png' }, title: 'Maya' })
  })
})
