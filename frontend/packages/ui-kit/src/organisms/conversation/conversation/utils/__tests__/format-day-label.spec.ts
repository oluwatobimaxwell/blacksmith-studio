import { describe, expect, it } from 'vitest'
import { formatDayLabel } from '../format-day-label'

const NOW = new Date('2026-10-17T15:00:00')

describe('formatDayLabel', () => {
  it('should name today and yesterday in words', () => {
    expect(formatDayLabel('2026-10-17T09:00:00', NOW)).toBe('Today')
    expect(formatDayLabel('2026-10-16T23:00:00', NOW)).toBe('Yesterday')
  })

  it('should give the year only once it is not this one', () => {
    expect(formatDayLabel('2026-09-01T09:00:00', NOW)).not.toMatch(/2026/)
    expect(formatDayLabel('2025-09-01T09:00:00', NOW)).toMatch(/2025/)
  })
})
