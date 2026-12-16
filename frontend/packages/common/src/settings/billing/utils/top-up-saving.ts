import type { CreditConfig } from '@blacksmith/api'
import { creditsToCents } from './estimate'

export interface TopUpSaving {
  /** What the credits would cost at the standard rate, in USD cents. */
  standardCents: number
  /** How much the plan takes off that, in USD cents. */
  savedCents: number
  percent: number
  planName: string
}

/** What the workspace's plan saves on these credits; null when it
 *  gives no discount. */
export function topUpSaving(credits: number, config: CreditConfig | null): TopUpSaving | null {
  if (!config || config.discount_percent <= 0 || credits <= 0) return null
  const standardCents = creditsToCents(credits, config.standard_price_per_credit_micros)
  const paidCents = creditsToCents(credits, config.price_per_credit_micros)
  return {
    standardCents,
    savedCents: Math.max(standardCents - paidCents, 0),
    percent: config.discount_percent,
    planName: config.discount_plan_name,
  }
}
