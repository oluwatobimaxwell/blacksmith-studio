/**
 * Showing catalog prices in the reader's currency, from the registry.
 *
 * The interesting cases are refusals: a conversion we cannot stand
 * behind is worse than none, because a buyer cannot tell a wrong naira
 * figure from a right one.
 */
import { describe, expect, it } from 'vitest'
import type { CurrenciesResponse } from '@blacksmith/api'
import { catalogPriceFormat } from '../catalog-price-format'
import { formatCatalogIn } from '../format-catalog-in'
import { readerCurrency } from '../reader-currency'

const REGISTRY: CurrenciesResponse = {
  catalog: 'USD',
  currencies: [
    { code: 'USD', symbol: '$', name: 'US dollar', label: 'dollars', decimals: 2, time_zones: [], per_usd: 1 },
    {
      code: 'NGN',
      symbol: '₦',
      name: 'Nigerian naira',
      label: 'naira',
      decimals: 2,
      time_zones: ['Africa/Lagos'],
      per_usd: 1_400,
    },
    {
      code: 'GBP',
      symbol: '£',
      name: 'British pound',
      label: 'pounds',
      decimals: 2,
      time_zones: ['Europe/London'],
      per_usd: null,
    },
  ],
}

describe('readerCurrency', () => {
  it('should read a Lagos reader as naira', () => {
    expect(readerCurrency(REGISTRY, 'Africa/Lagos')).toBe('NGN')
  })

  it('should read anyone else as the catalog currency', () => {
    expect(readerCurrency(REGISTRY, 'America/New_York')).toBe('USD')
  })

  it('should read dollars before the registry loads', () => {
    expect(readerCurrency(undefined, 'Africa/Lagos')).toBe('USD')
  })
})

describe('formatCatalogIn', () => {
  it('should convert a catalog amount at the registry rate', () => {
    expect(formatCatalogIn(2_500, 'NGN', REGISTRY)).toBe('₦35,000')
  })

  it('should write nothing for a currency it has no rate for', () => {
    expect(formatCatalogIn(2_500, 'GBP', REGISTRY)).toBe('')
    expect(formatCatalogIn(2_500, 'GHS', REGISTRY)).toBe('')
  })

  it('should write nothing before the registry loads', () => {
    expect(formatCatalogIn(2_500, 'NGN', undefined)).toBe('')
  })
})

describe('catalogPriceFormat', () => {
  it('should write prices in the reader currency', () => {
    expect(catalogPriceFormat(REGISTRY, 'Africa/Lagos')(1_400)).toBe('₦19,600')
  })

  it('should write dollars elsewhere', () => {
    expect(catalogPriceFormat(REGISTRY, 'America/New_York')(1_400)).toBe('$14')
  })

  it('should fall back to dollars for a reader currency with no rate', () => {
    expect(catalogPriceFormat(REGISTRY, 'Europe/London')(1_400)).toBe('$14')
  })

  it('should write dollars before the registry loads', () => {
    expect(catalogPriceFormat(undefined, 'Africa/Lagos')(1_400)).toBe('$14')
  })
})
