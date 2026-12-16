import { act, renderHook } from '@testing-library/react'
import { format, subDays } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { useDateRange } from '../use-date-range'

const iso = (date: Date) => format(date, 'yyyy-MM-dd')

describe('useDateRange', () => {
  it('should start on the initial preset with a trailing window ending today', () => {
    const { result } = renderHook(() => useDateRange({ presets: ['7d', '30d', '90d', 'custom'] }))
    expect(result.current.preset).toBe('30d')
    expect(result.current.dateTo).toBe(iso(new Date()))
    expect(result.current.dateFrom).toBe(iso(subDays(new Date(), 29)))
    expect(result.current.hasCustom).toBe(true)
  })

  it('should re-resolve when the preset changes', () => {
    const { result } = renderHook(() => useDateRange({ presets: ['7d', '30d'] }))
    act(() => result.current.setPreset('7d'))
    expect(result.current.preset).toBe('7d')
    expect(result.current.dateFrom).toBe(iso(subDays(new Date(), 6)))
    expect(result.current.hasCustom).toBe(false)
  })

  it('should list presets with their availability and hide custom from the options', () => {
    const { result } = renderHook(() =>
      useDateRange({
        presets: ['30d', 'this-sprint', 'all-time', 'custom'],
        anchors: { allTimeStart: '2026-01-01' },
      }),
    )
    expect(result.current.options).toEqual([
      { value: '30d', label: 'Last 30 days', available: true },
      { value: 'this-sprint', label: 'This sprint', available: false },
      { value: 'all-time', label: 'All time', available: true },
    ])
  })

  it('should read an unavailable preset as the fallback', () => {
    const { result } = renderHook(() => useDateRange({ presets: ['30d', 'this-sprint'], initialPreset: 'this-sprint' }))
    expect(result.current.preset).toBe('30d')
  })

  it('should keep custom bounds inside the ceiling', () => {
    const { result } = renderHook(() => useDateRange({ presets: ['30d', 'custom'], maxRangeDays: 10 }))
    act(() => result.current.setPreset('custom'))
    act(() => result.current.setCustomFrom(null))
    expect(result.current.minDate).toBe(iso(subDays(new Date(), 10)))
    expect(result.current.customFrom).toBe(iso(new Date()))
    expect(result.current.dateFrom).toBe(result.current.customFrom)
  })
})
