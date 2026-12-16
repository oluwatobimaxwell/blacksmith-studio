const COMPACT = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

/** A count short enough for a glance: 950, 12.4K, 1.2M. */
export function formatCompactNumber(value: number): string {
  return COMPACT.format(value)
}
