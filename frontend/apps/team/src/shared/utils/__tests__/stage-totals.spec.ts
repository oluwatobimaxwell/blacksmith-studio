import { describe, expect, it } from 'vitest'
import { stageTotals } from '../stage-totals'

describe('stageTotals', () => {
  it('should count what is done of everything', () => {
    expect(
      stageTotals([
        { id: 'todo', value: 3 },
        { id: 'done', value: 1 },
      ] as never),
    ).toEqual({ done: 1, total: 4 })
  })
})
