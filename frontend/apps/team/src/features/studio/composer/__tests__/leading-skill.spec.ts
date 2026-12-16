import { describe, expect, it } from 'vitest'
import { leadingSkill } from '../utils/leading-skill'

describe('leadingSkill', () => {
  it('should find the skill a request starts with, and say what it does', () => {
    expect(leadingSkill('/write-artifact A spec')).toEqual({
      text: '/write-artifact',
      title: 'Write an artifact',
      description: 'A plan, spec or notes, saved to Artifacts',
    })
  })

  it('should find nothing in a plain request', () => {
    expect(leadingSkill('Write a spec')).toBeNull()
  })
})
