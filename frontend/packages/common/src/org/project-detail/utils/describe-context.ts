import { formatRelativeTime, getSpecializationLabel } from '../../../utils'

/** A developer's focus and how fresh their last update is. */
export function describeContext(specialization: string, lastUpdateAt: string | null): string {
  const focus = getSpecializationLabel(specialization)
  const freshness = lastUpdateAt ? `updated ${formatRelativeTime(lastUpdateAt)}` : 'no updates yet'
  return [focus, freshness].filter(Boolean).join(' · ')
}
