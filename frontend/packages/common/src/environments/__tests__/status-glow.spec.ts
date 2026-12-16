import { describe, expect, it } from 'vitest'
import { statusGlow } from '../utils/status-glow'

describe('statusGlow', () => {
  it('should light the head in the colour of how the environment is, and not at all with nothing to say', () => {
    expect(statusGlow('success')).toBe('success.soft')
    expect(statusGlow('danger')).toBe('danger.soft')
    expect(statusGlow('working')).toBe('brand.soft')
    expect(statusGlow(null)).toBe('transparent')
  })
})
