import { useMemo } from 'react'
import { useMe } from '../../hooks'
import { usePricing } from '../../queries/billing'
import type { WorkspaceKind } from '../../workspace-app/types'
import { FREE_PLAN_LABEL, freePlanKinds, noTrialNote, trialDaysByKind, trialLabel } from '../utils'

/** How a new workspace would start: on a free trial, on its kind's free plan, or with a plan to pick. A person has
 *  one trial of each kind, in the first workspace of that kind they make: after that, none of it. */
export function useWorkspaceTrial() {
  const me = useMe()
  const pricing = usePricing()
  const usedKinds = me.data?.used_trial_kinds ?? []
  const days = useMemo(() => trialDaysByKind(pricing.data?.plans ?? []), [pricing.data])
  const freeKinds = useMemo(() => freePlanKinds(pricing.data?.plans ?? []), [pricing.data])

  const offersTrial = (kind: WorkspaceKind): boolean => Boolean(days[kind])
  const startsWithTrial = (kind: WorkspaceKind): boolean => !usedKinds.includes(kind) && offersTrial(kind)
  const startsFree = (kind: WorkspaceKind): boolean => !startsWithTrial(kind) && freeKinds.has(kind)

  return {
    /** It starts with neither a trial nor a free plan, so it opens on its plans. */
    needsPlan: (kind: WorkspaceKind): boolean => !startsWithTrial(kind) && !startsFree(kind),
    /** "Free for 7 days", "Free, with 7 days of everything" or "Free plan", or null when it starts with neither or the plans haven't loaded. */
    labelFor: (kind: WorkspaceKind): string | null =>
      startsWithTrial(kind)
        ? trialLabel(days[kind] ?? 0, freeKinds.has(kind))
        : startsFree(kind)
          ? FREE_PLAN_LABEL
          : null,
    /** Why this kind would start without a trial or a free plan, or null when it has one or the plans haven't
     *  loaded. */
    noteFor: (kind: WorkspaceKind): string | null =>
      pricing.data && !startsWithTrial(kind) && !startsFree(kind) ? noTrialNote(offersTrial(kind)) : null,
  }
}
