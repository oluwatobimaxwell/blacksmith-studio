import { describe, expect, it } from 'vitest'
import { MAX_STEPS, mergeSteps } from '../work-steps'

describe('mergeSteps', () => {
  it('should order steps by their number, not their arrival', () => {
    const merged = mergeSteps(
      [],
      [
        { seq: 2, line: 'second' },
        { seq: 1, line: 'first' },
      ],
    )

    expect(merged.map((step) => step.line)).toEqual(['first', 'second'])
  })

  it('should not show a step twice when both sources carry it', () => {
    const merged = mergeSteps(
      [{ seq: 1, line: 'reading `views.py`' }],
      [
        { seq: 1, line: 'reading `views.py`' },
        { seq: 2, line: 'searching for `TODO`' },
      ],
    )

    expect(merged.map((step) => step.seq)).toEqual([1, 2])
  })

  it('should keep only the most recent steps', () => {
    const arriving = Array.from({ length: MAX_STEPS + 10 }, (_, index) => ({
      seq: index + 1,
      line: `step ${index + 1}`,
    }))

    const merged = mergeSteps([], arriving)

    expect(merged).toHaveLength(MAX_STEPS)
    expect(merged.at(-1)?.line).toBe(`step ${MAX_STEPS + 10}`)
  })

  it('should ignore a step with no line to show', () => {
    expect(mergeSteps([], [{ seq: 1, line: '' }])).toEqual([])
  })
})
