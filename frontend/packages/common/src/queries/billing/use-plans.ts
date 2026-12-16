import { billingPlansListOptions, useApiQuery } from '@blacksmith/api'

/**
 * Fetches the plan catalog (Free / Premium / Academy) — the source
 * of truth for the Plan tab's comparison cards. Plans are static
 * code-defined data on the backend; cached for the session.
 *
 * `enabled` for callers that mount before they need it. The buy-credits
 * modal renders on the Credits page whether or not it is open, and it
 * reads plans only to derive an exchange rate — without this it fetched
 * the catalogue for every visitor who never pressed the button.
 */
export function usePlans(enabled = true) {
  return useApiQuery({
    ...billingPlansListOptions(),
    enabled,
  })
}
