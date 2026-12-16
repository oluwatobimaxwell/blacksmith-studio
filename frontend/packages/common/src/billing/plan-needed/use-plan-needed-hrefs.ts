import { useQuotaFailureHrefs } from '../../hooks/use-conversation-thread/conversation-links'

/** Where the plan-needed button leads in the host app, for the
 *  workspace open now: the same destinations a refused chat message
 *  offers. Empty strings until the host knows the workspace. */
export function usePlanNeededHrefs(): { plansHref: string; paymentHref: string } {
  const hrefs = useQuotaFailureHrefs()
  return { plansHref: hrefs.upgrade_plan ?? '', paymentHref: hrefs.top_up ?? '' }
}
