import type { ProjectDashboard } from '@blacksmith/api'
import { metricDelta, type MetricDelta } from './metric-delta'
import { approvalShare, formatDuration, shippedShare } from './project-metrics'

/** One headline figure of the Delivery section or the overview: its value, its change on the period before, and a line under it. */
export interface DeliveryFigure {
  key: string
  label: string
  value: string
  delta: MetricDelta | null
  note: string
}

/** The window's four figures against the window before it: tasks shipped, cycle time, pull requests merged, and
 *  reviews approved first time. */
export function deliveryFigures(current: ProjectDashboard, previous: ProjectDashboard | undefined): DeliveryFigure[] {
  const { delivery, code, flow } = current
  const share = shippedShare(delivery.tasks_planned, delivery.tasks_shipped)
  const approval = approvalShare(code.review_outcomes)
  const decided = code.review_outcomes.approved + code.review_outcomes.changes_requested
  return [
    {
      key: 'shipped',
      label: 'Tasks shipped',
      value: String(delivery.tasks_shipped),
      delta: metricDelta(delivery.tasks_shipped, previous?.delivery.tasks_shipped ?? null, {
        better: 'up',
        as: 'percent',
      }),
      note: share == null ? 'Nothing was planned in this window' : `of ${delivery.tasks_planned} planned, ${share}%`,
    },
    {
      key: 'cycle',
      label: 'Median cycle time',
      value: formatDuration(flow.cycle_time.median_hours),
      delta: metricDelta(flow.cycle_time.median_hours, previous?.flow.cycle_time.median_hours ?? null, {
        better: 'down',
        as: 'raw',
        format: (hours) => formatDuration(hours),
      }),
      note: flow.cycle_time.sample_size
        ? `90% within ${formatDuration(flow.cycle_time.p90_hours)}`
        : 'No tasks finished yet',
    },
    {
      key: 'merged',
      label: 'Pull requests merged',
      value: String(code.prs_merged),
      delta: metricDelta(code.prs_merged, previous?.code.prs_merged ?? null, { better: 'up', as: 'percent' }),
      note: `of ${code.prs_opened} opened`,
    },
    {
      key: 'approval',
      label: 'Approved first time',
      value: approval == null ? '–' : `${approval}%`,
      delta: previous
        ? metricDelta(approval, approvalShare(previous.code.review_outcomes), { better: 'up', as: 'points' })
        : null,
      note: decided ? `${code.review_outcomes.approved} of ${decided} reviews` : 'No reviews decided yet',
    },
  ]
}
