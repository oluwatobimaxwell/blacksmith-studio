import pluralize from 'pluralize'

/** "Free for 7 days", or "Free, with 7 days of everything" for a kind that stays free after it. */
export function trialLabel(days: number, staysFree: boolean): string {
  if (staysFree) return `Free, with ${pluralize('day', days, true)} of everything`
  return `Free for ${pluralize('day', days, true)}`
}
