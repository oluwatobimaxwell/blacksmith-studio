import type { MetricTrend } from './metric-trend'

/** The colour token each kind of trend is written in. */
export const TREND_COLOR: Record<MetricTrend['tone'], string> = { good: 'success', bad: 'danger', flat: 'ink.faint' }
