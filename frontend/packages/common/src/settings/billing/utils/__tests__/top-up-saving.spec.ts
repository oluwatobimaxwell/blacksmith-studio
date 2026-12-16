import { describe, expect, it } from 'vitest'
import type { CreditConfig } from '@blacksmith/api'
import { topUpSaving } from '../top-up-saving'

const CONFIG = {
  price_per_credit_micros: 4_750,
  standard_price_per_credit_micros: 5_000,
  discount_percent: 5,
  discount_plan_name: 'School Starter',
} as CreditConfig

describe('topUpSaving', () => {
  it('should say what the plan takes off the standard price', () => {
    expect(topUpSaving(10_000, CONFIG)).toEqual({
      standardCents: 5_000,
      savedCents: 250,
      percent: 5,
      planName: 'School Starter',
    })
  })

  it('should say nothing without a discount', () => {
    expect(topUpSaving(10_000, { ...CONFIG, discount_percent: 0 })).toBeNull()
  })
})
