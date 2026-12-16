import { describe, expect, it } from 'vitest'
import { syncedWhen } from '../synced-when'

const now = new Date('2026-09-06T12:00:00Z')

describe('syncedWhen', () => {
  it('should read as a sentence tail for recent and older studies', () => {
    expect(syncedWhen('2026-09-06T11:59:50Z', now)).toBe('just now')
    expect(syncedWhen('2026-09-06T09:00:00Z', now)).toBe('3h ago')
    expect(syncedWhen('2026-09-04T12:00:00Z', now)).toBe('2d ago')
  })

  it('should name the day once a week has passed', () => {
    expect(syncedWhen('2026-08-20T12:00:00Z', now)).toMatch(/^on /)
  })

  it('should be empty for an unreadable timestamp', () => {
    expect(syncedWhen('not a date', now)).toBe('')
  })
})
