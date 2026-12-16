import { describe, expect, it } from 'vitest'
import { formatMessageTime } from '../format-message-time'

const NOW = new Date('2026-10-17T15:00:00')

describe('formatMessageTime', () => {
  it('should give today’s messages as an age', () => {
    expect(formatMessageTime('2026-10-17T14:59:40', NOW)).toBe('just now')
    expect(formatMessageTime('2026-10-17T14:48:00', NOW)).toBe('12 min')
    expect(formatMessageTime('2026-10-17T12:00:00', NOW)).toBe('3h')
  })

  it('should give an older message its clock time, since its day is above it', () => {
    expect(formatMessageTime('2026-10-16T09:05:00', NOW)).toMatch(/09.05|9.05/)
  })
})
