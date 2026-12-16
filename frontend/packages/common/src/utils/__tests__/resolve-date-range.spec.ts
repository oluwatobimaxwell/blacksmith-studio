import { describe, expect, it } from 'vitest'
import { isPresetAvailable, resolveDateRange } from '../resolve-date-range'

const base = {
  today: '2026-09-06',
  anchors: {},
  custom: { from: '2026-08-01', to: '2026-08-15' },
  maxRangeDays: 1096,
  fallback: '30d' as const,
}

describe('resolveDateRange', () => {
  it('should end trailing presets today and start them the right number of days back', () => {
    expect(resolveDateRange({ ...base, preset: '7d' })).toEqual({
      dateFrom: '2026-08-31',
      dateTo: '2026-09-06',
      effectivePreset: '7d',
    })
    expect(resolveDateRange({ ...base, preset: '30d' }).dateFrom).toBe('2026-08-08')
    expect(resolveDateRange({ ...base, preset: '90d' }).dateFrom).toBe('2026-06-09')
  })

  it('should pass a custom range through untouched', () => {
    expect(resolveDateRange({ ...base, preset: 'custom' })).toEqual({
      dateFrom: '2026-08-01',
      dateTo: '2026-08-15',
      effectivePreset: 'custom',
    })
  })

  it('should anchor this sprint to the sprint start', () => {
    const anchors = { sprintStart: '2026-08-24' }
    expect(resolveDateRange({ ...base, preset: 'this-sprint', anchors })).toEqual({
      dateFrom: '2026-08-24',
      dateTo: '2026-09-06',
      effectivePreset: 'this-sprint',
    })
  })

  it('should clamp all time to the ceiling and accept a datetime anchor', () => {
    const anchors = { allTimeStart: '2020-01-15T10:30:00Z' }
    const result = resolveDateRange({ ...base, preset: 'all-time', anchors, maxRangeDays: 366 })
    expect(result).toEqual({
      dateFrom: '2025-09-05',
      dateTo: '2026-09-06',
      effectivePreset: 'all-time',
    })
    expect(resolveDateRange({ ...base, preset: 'all-time', anchors: { allTimeStart: '2026-08-20' } }).dateFrom).toBe(
      '2026-08-20',
    )
  })

  it('should fall back when a preset has no anchor', () => {
    expect(resolveDateRange({ ...base, preset: 'this-sprint' })).toEqual({
      dateFrom: '2026-08-08',
      dateTo: '2026-09-06',
      effectivePreset: '30d',
    })
    expect(isPresetAvailable('this-sprint', {})).toBe(false)
    expect(isPresetAvailable('all-time', { allTimeStart: '2026-01-01' })).toBe(true)
    expect(isPresetAvailable('7d', {})).toBe(true)
  })
})
