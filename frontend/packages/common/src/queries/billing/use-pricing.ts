import { billingPricingPublicOptions, useApiQuery } from '@blacksmith/api'

/**
 * Single fetch that powers the in-product plans page (and the
 * marketing site's `/pricing`). Returns:
 *   - `plans` with prices, structural limits, qualitative features,
 *     CTA hint, and `highlight` flag for the "Most popular" badge
 *   - `compare_sections` for the comparison table
 *   - `faqs` for the FAQ accordion
 *   - `region` echo (null when no override applied)
 *
 * Backend caches naturally — the payload only changes when
 * `apps/billing/plans/catalog.py` or `marketing.py` redeploy.
 */
export function usePricing() {
  return useApiQuery({
    ...billingPricingPublicOptions(),
  })
}
