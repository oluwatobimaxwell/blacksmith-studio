import { describe, expect, it, vi } from 'vitest'
import { skillActions } from '../utils/skill-actions'
import { SKILL_COMMANDS } from '../utils/skill-commands'

describe('skillActions', () => {
  it('should put the picked skill in the composer rather than send it', () => {
    const fill = vi.fn()
    const review = skillActions(fill, SKILL_COMMANDS).find((action) => action.command === '/code-review')!

    review.run()

    expect(fill).toHaveBeenCalledWith('/code-review')
  })
})
