import type { BillingMode } from '@blacksmith/common/queries/billing'

/** What the billing entry is called where it is not a subscription: credits bought, or a self-hosted Studio's own AI
 *  account. */
export const BILLING_SECTION_LABELS: Partial<Record<BillingMode, string>> = {
  credit: 'Credits',
  usage: 'AI account',
}
