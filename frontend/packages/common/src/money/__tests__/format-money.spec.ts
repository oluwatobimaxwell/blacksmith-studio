import { describe, expect, it } from 'vitest'
import type { Currency } from '@blacksmith/api'
import { convertMinor } from '../convert-minor'
import { formatMajorMoney, formatMoney } from '../format-money'

const currency = (code: string, perUsd: number | null): Currency =>
  ({ code, symbol: '', name: '', label: '', decimals: 2, time_zones: [], per_usd: perUsd }) as Currency

describe('formatMoney', () => {
  it('should drop the cents on a whole amount', () => {
    expect(formatMoney(1_900, 'USD')).toBe('$19')
  })

  it('should write cents to two places', () => {
    expect(formatMoney(1_950, 'USD')).toBe('$19.50')
  })

  it('should write each currency with its own symbol', () => {
    expect(formatMoney(1_599_950, 'NGN')).toBe('₦15,999.50')
    expect(formatMajorMoney(50, 'GBP')).toBe('£50')
  })

  it('should write a sub-cent figure to the places asked for', () => {
    expect(formatMajorMoney(0.005, 'USD', { min: 2, max: 4 })).toBe('$0.005')
  })
})

describe('convertMinor', () => {
  it('should convert at the registry rates', () => {
    expect(convertMinor(500, currency('USD', 1), currency('NGN', 1_400))).toBe(700_000)
  })

  it('should refuse a currency with no rate', () => {
    expect(convertMinor(500, currency('USD', 1), currency('GBP', null))).toBeNull()
  })
})
