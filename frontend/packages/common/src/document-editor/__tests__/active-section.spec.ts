import { describe, expect, it } from 'vitest'
import { activeSection } from '../utils/active-section'

const TOPS = [
  { id: 'tasks', top: 900 },
  { id: 'dates', top: 0 },
  { id: 'goal', top: 300 },
]

describe('activeSection', () => {
  it('should mark the last section whose top has passed the reading line, in page order', () => {
    expect(activeSection(TOPS, 120, false)).toBe('dates')
    expect(
      activeSection(
        TOPS.map((s) => ({ ...s, top: s.top - 250 })),
        120,
        false,
      ),
    ).toBe('goal')
  })

  it('should mark the first section before any has reached the line', () => {
    expect(
      activeSection(
        TOPS.map((s) => ({ ...s, top: s.top + 400 })),
        120,
        false,
      ),
    ).toBe('dates')
  })

  it('should mark the last section once the page is scrolled to its end', () => {
    expect(activeSection(TOPS, 120, true)).toBe('tasks')
  })

  it('should mark nothing in a document with no sections', () => {
    expect(activeSection([], 120, false)).toBeNull()
  })
})
