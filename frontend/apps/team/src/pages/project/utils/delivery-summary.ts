import pluralize from 'pluralize'
import type { ProjectDashboard } from '@blacksmith/api'
import { approvalShare, formatDuration } from './project-metrics'

/** How shipping compares with the window before, in words: "3 more than", "as many as". */
function comparedWithBefore(now: number, before: number | null): string | null {
  if (before == null) return null
  const change = now - before
  if (change === 0) return 'As many as the period before.'
  return `${Math.abs(change)} ${change > 0 ? 'more' : 'fewer'} than the period before.`
}

/**
 * The window in a heading and a line, for reading before the figures: how many tasks shipped, then against the window
 * before, how long half of them took, and how often a review passed first time. With nothing shipped, what was
 * planned and opened.
 */
export function deliverySummary(
  current: ProjectDashboard,
  previous: ProjectDashboard | undefined,
): { title: string; line: string } {
  const { delivery, code, flow } = current
  const shipped = delivery.tasks_shipped
  if (shipped === 0 && code.prs_merged === 0) {
    return {
      title: 'Nothing shipped in this window yet',
      line: `${pluralize('task', delivery.tasks_planned, true)} planned, ${pluralize('pull request', code.prs_opened, true)} opened.`,
    }
  }
  const median = flow.cycle_time.median_hours
  const approval = approvalShare(code.review_outcomes)
  const parts = [
    comparedWithBefore(shipped, previous?.delivery.tasks_shipped ?? null),
    flow.cycle_time.sample_size && median != null ? `Half were done within ${formatDuration(median)}.` : null,
    approval != null ? `${approval}% of reviews passed first time.` : null,
  ]
  return { title: `${pluralize('task', shipped, true)} shipped`, line: parts.filter(Boolean).join(' ') }
}
