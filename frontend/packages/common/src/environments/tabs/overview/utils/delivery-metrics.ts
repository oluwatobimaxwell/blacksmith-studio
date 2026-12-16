import pluralize from 'pluralize'
import type { DeployFigures } from '@blacksmith/api'
import { formatDuration } from '../../../../utils/format-duration'
import type { NoteTone } from '../../../../tone-note'
import { DELIVERY_BANDS } from './delivery-bands'
import { metricTrend, type MetricTrend } from './metric-trend'

/** One of an environment's delivery metrics: its figure, a line on what is behind it, and its change on the period before. */
export interface DeliveryMetric {
  key: string
  label: string
  value: string
  note: string
  trend: MetricTrend | null
  /** How it stands against the bands teams measure themselves by; none with nothing to judge. */
  tone?: NoteTone
}

/**
 * How an environment delivered, the way teams measure it: how often it deploys, how often a deploy fails, how long one
 * takes to go live, and how long it stays broken after one fails. Each against the period before. The server works
 * the figures out from every deploy of the window; this only words them. `period` ends the notes: "in the last 30 days".
 */
export function deliveryMetrics(
  current: DeployFigures,
  previous: DeployFigures | undefined,
  period: string,
): DeliveryMetric[] {
  return [
    {
      key: 'frequency',
      label: 'Deploy frequency',
      value: `${current.per_week} / week`,
      note: `${pluralize('deploy', current.deploys, true)} ${period}`,
      trend: metricTrend(current.deploys, previous?.deploys ?? null, 'up'),
      tone: DELIVERY_BANDS.frequency(current.per_week, current.deploys),
    },
    {
      key: 'failure',
      label: 'Change failure rate',
      value: current.failure_rate === null ? '–' : `${current.failure_rate}%`,
      note:
        current.failure_rate === null
          ? 'No deploy finished yet'
          : `${current.failed} of ${current.finished} deploys failed`,
      trend: metricTrend(current.failure_rate, previous?.failure_rate ?? null, 'down', 'points'),
      tone: DELIVERY_BANDS.failure(current.failure_rate),
    },
    {
      key: 'lead',
      label: 'Time to go live',
      value: current.go_live_median_seconds === null ? '–' : formatDuration(current.go_live_median_seconds),
      note:
        current.go_live_p90_seconds === null
          ? 'Nothing went live yet'
          : `Median · 90% within ${formatDuration(current.go_live_p90_seconds)}`,
      trend: metricTrend(current.go_live_median_seconds, previous?.go_live_median_seconds ?? null, 'down'),
      tone: DELIVERY_BANDS.goLive(current.go_live_median_seconds),
    },
    {
      key: 'restore',
      label: 'Time to restore',
      value:
        current.restore_median_seconds === null
          ? current.is_down
            ? 'Down now'
            : '–'
          : formatDuration(current.restore_median_seconds),
      note:
        current.failed === 0
          ? `No failures ${period}`
          : current.is_down
            ? 'The latest deploy has not been fixed yet'
            : `Median across ${pluralize('failure', current.restores, true)}`,
      trend: metricTrend(current.restore_median_seconds, previous?.restore_median_seconds ?? null, 'down'),
      tone: DELIVERY_BANDS.restore(current.restore_median_seconds, current.is_down),
    },
  ]
}
