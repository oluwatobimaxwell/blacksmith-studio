import { describe, expect, it } from 'vitest'
import { formatDayDate } from '../format-day-date'

describe('formatDayDate', () => {
  it('should name the weekday, day and month', () => {
    expect(formatDayDate('2026-10-02T09:00:00')).toBe('Fri 2 Oct')
  })

  it('should return empty string for missing or unparseable input', () => {
    expect(formatDayDate(null)).toBe('')
    expect(formatDayDate('not-a-date')).toBe('')
  })
})
