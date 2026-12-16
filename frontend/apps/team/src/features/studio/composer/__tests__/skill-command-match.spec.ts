import { describe, expect, it } from 'vitest'
import { skillInMessage } from '../utils/skill-command-match'

describe('skillInMessage', () => {
  it('should find the skill a message runs, and what was written after it', () => {
    const ran = skillInMessage('/create-pr  draft please')

    expect(ran?.skill.command).toBe('/create-pr')
    expect(ran?.rest).toBe('draft please')
  })

  it('should find none in an ordinary message or an unknown command', () => {
    expect(skillInMessage('Please /plan this')).toBeNull()
    expect(skillInMessage('/compact')).toBeNull()
  })
})
