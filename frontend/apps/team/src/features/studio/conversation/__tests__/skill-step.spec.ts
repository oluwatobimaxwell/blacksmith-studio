import { describe, expect, it } from 'vitest'
import { isSkillText, skillUsedIn } from '../utils/skill-step'
import { withStep } from '../utils/turn-blocks'

describe('skillUsedIn', () => {
  it('should find the skill a step took up, as runs write it now and wrote it before', () => {
    expect(skillUsedIn('using the skill `create-pr`')).toBe('create-pr')
    expect(skillUsedIn('looking at `blacksmith:create-pr`')).toBe('create-pr')
  })

  it('should find none in a step that read a file', () => {
    expect(skillUsedIn('looking at `api/views.py`')).toBeNull()
  })
})

describe('withStep', () => {
  it('should show a skill taken up as its own block, and leave its instructions out', () => {
    const used = withStep([], 'r1', { seq: 1, line: 'looking at `blacksmith:create-pr`', kind: 'tool' } as never)
    const read = withStep(used, 'r1', {
      seq: 2,
      line: 'Base directory for this skill: /srv/plugin/skills/create-pr\n\nOpen a pull request',
      kind: 'said',
    } as never)

    expect(read).toEqual([{ type: 'skill', id: 'r1:1', name: 'create-pr' }])
    expect(isSkillText('Leaving the install to CI.')).toBe(false)
  })

  it('should keep the steps either side of a skill in one run', () => {
    const before = withStep([], 'r1', { seq: 1, line: 'Read README.md', kind: 'tool' } as never)
    const used = withStep(before, 'r1', { seq: 2, line: 'using the skill `write-artifact`', kind: 'tool' } as never)
    const after = withStep(used, 'r1', { seq: 3, line: 'Read check.sh', kind: 'tool' } as never)

    expect(after.map((block) => block.type)).toEqual(['work', 'skill'])
    expect(after[0]?.type === 'work' && after[0].steps).toHaveLength(2)
  })
})
