import { describe, expect, it } from 'vitest'
import { chartMax, chartPaths } from './chart-paths'

const at = '2026-11-20T10:00:00Z'

describe('chartPaths', () => {
  it('should draw one run per stretch of readings, broken at a gap', () => {
    const { line } = chartPaths(
      [
        { at, value: 0 },
        { at, value: 50 },
        { at, value: null },
        { at, value: 100 },
        { at, value: 100 },
      ],
      100,
    )

    expect(line).toBe('M0,100L25,50M75,0L100,0')
  })

  it('should widen a lone reading so it still shows', () => {
    expect(
      chartPaths(
        [
          { at, value: null },
          { at, value: 50 },
          { at, value: null },
        ],
        100,
      ).line,
    ).toBe('M25,50L75,50')
  })

  it('should top the scale a little over the highest reading unless told', () => {
    expect(chartMax([{ at, value: 10 }])).toBe(12)
    expect(chartMax([{ at, value: null }])).toBe(1)
    expect(chartMax([{ at, value: 10 }], 100)).toBe(100)
  })
})
