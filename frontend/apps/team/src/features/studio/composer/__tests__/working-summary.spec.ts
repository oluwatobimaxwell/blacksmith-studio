import { describe, expect, it } from 'vitest'
import { workingSummary } from '../utils/working-summary'

describe('workingSummary', () => {
  it('should name two tickets and count the rest', () => {
    expect(workingSummary(['S2-001'])).toBe('S2-001')
    expect(workingSummary(['S2-001', 'S2-002'])).toBe('S2-001 and S2-002')
    expect(workingSummary(['S2-001', 'S2-002', 'S2-003', 'S2-005'])).toBe('S2-001, S2-002 and 2 others')
  })
})
