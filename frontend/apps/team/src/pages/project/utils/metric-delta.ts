export type DeltaTone = 'good' | 'bad' | 'flat'

/** A figure's change on the period before, worded and judged. */
export interface MetricDelta {
  text: string
  tone: DeltaTone
}

interface DeltaOptions {
  /** Which way is better: more shipped is good, a longer cycle time is not. */
  better: 'up' | 'down'
  /** How the change reads: a percent of the old figure, points of a percent, or the figure's own unit. */
  as: 'percent' | 'points' | 'raw'
  /** Formats a raw change, such as hours as days. */
  format?: (value: number) => string
}

/** The change from `previous` to `current`, or null when there is nothing to compare against. */
export function metricDelta(
  current: number | null,
  previous: number | null,
  { better, as, format }: DeltaOptions,
): MetricDelta | null {
  if (current == null || previous == null) return null
  const change = current - previous
  if (as === 'percent' && previous === 0) return null
  const amount =
    as === 'percent' ? Math.round((change / previous) * 100) : as === 'points' ? Math.round(change) : change
  if (amount === 0) return { text: 'No change', tone: 'flat' }
  const sign = amount > 0 ? '+' : '−'
  const magnitude = Math.abs(amount)
  const text =
    as === 'percent'
      ? `${sign}${magnitude}%`
      : as === 'points'
        ? `${sign}${magnitude} pts`
        : `${sign}${format ? format(magnitude) : magnitude}`
  const improved = better === 'up' ? amount > 0 : amount < 0
  return { text, tone: improved ? 'good' : 'bad' }
}

/** The colour token a change is shown in: green for the right way, amber for the wrong one. */
export const DELTA_COLOR: Record<DeltaTone, string> = { good: 'success', bad: 'warning', flat: 'ink.faint' }
