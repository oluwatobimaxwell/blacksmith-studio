/** A metric's change on the window before, worded, and whether it went the right way. */
export interface MetricTrend {
  text: string
  tone: 'good' | 'bad' | 'flat'
}

/** The change from `previous` to `current`, as a percent of the old figure or in points of a percent; null when there
 *  is nothing to compare. `better` says which way is good: more deploys, fewer failures. */
export function metricTrend(
  current: number | null,
  previous: number | null,
  better: 'up' | 'down',
  as: 'percent' | 'points' = 'percent',
): MetricTrend | null {
  if (current === null || previous === null) return null
  if (as === 'percent' && previous === 0) return null
  const amount = as === 'percent' ? Math.round(((current - previous) / previous) * 100) : current - previous
  if (amount === 0) return { text: 'No change', tone: 'flat' }
  const improved = better === 'up' ? amount > 0 : amount < 0
  return {
    text: `${amount > 0 ? '+' : '−'}${Math.abs(amount)}${as === 'percent' ? '%' : ' pts'}`,
    tone: improved ? 'good' : 'bad',
  }
}
