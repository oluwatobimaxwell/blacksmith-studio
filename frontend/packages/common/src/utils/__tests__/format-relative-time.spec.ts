import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatRelativeTime } from '../format-relative-time'

describe('formatRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-05-11T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should say just now under a minute', () => {
    expect(formatRelativeTime('2026-05-11T12:00:00Z')).toBe('just now')
    expect(formatRelativeTime('2026-05-11T11:59:01Z')).toBe('just now')
  })

  it('should count from one minute', () => {
    expect(formatRelativeTime('2026-05-11T11:59:00Z')).toBe('1 minute ago')
  })

  it('should format minutes', () => {
    expect(formatRelativeTime('2026-05-11T11:55:00Z')).toBe('5 minutes ago')
  })

  it('should format days', () => {
    expect(formatRelativeTime('2026-05-08T12:00:00Z')).toBe('3 days ago')
  })

  it('should format months', () => {
    expect(formatRelativeTime('2026-02-11T12:00:00Z')).toBe('3 months ago')
  })

  it('should return empty string for unparseable input', () => {
    expect(formatRelativeTime('not-a-date')).toBe('')
    expect(formatRelativeTime('')).toBe('')
  })
})
