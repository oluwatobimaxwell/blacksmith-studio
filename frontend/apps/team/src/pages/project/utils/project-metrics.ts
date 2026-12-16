import type { ReviewOutcomes, SprintVelocity, ThroughputPoint } from '@blacksmith/api'

/** Hours as a reader says them: under a day in hours, otherwise in days to one place. */
export function formatDuration(hours: number | null): string {
  if (hours == null) return '–'
  if (hours < 24) return `${Math.round(hours)}h`
  return `${(hours / 24).toFixed(1)}d`
}

/** How many planned tasks shipped, as a whole percent, or null with nothing planned. */
export function shippedShare(planned: number, shipped: number): number | null {
  return planned > 0 ? Math.round((shipped / planned) * 100) : null
}

/** Each sprint's planned and shipped tasks, oldest first, as the two series of a grouped bar chart. */
export function velocitySeries(velocity: SprintVelocity[]) {
  return {
    categories: velocity.map((sprint) => sprint.code),
    planned: velocity.map((sprint) => sprint.planned),
    shipped: velocity.map((sprint) => sprint.shipped),
  }
}

/** Tasks started and shipped, and pull requests merged, per bucket of the window. */
/** Whether anything started, shipped or merged in the window: an all-zero chart says nothing. */
export function hasThroughput(points: ThroughputPoint[]): boolean {
  return points.some((point) => point.tasks_started + point.tasks_shipped + point.prs_merged > 0)
}

export function throughputSeries(points: ThroughputPoint[]) {
  return {
    categories: points.map((point) => point.bucket),
    started: points.map((point) => point.tasks_started),
    shipped: points.map((point) => point.tasks_shipped),
    merged: points.map((point) => point.prs_merged),
  }
}

/** One slice of the review donut: its name, how many, and the colour token it is drawn in. */
export interface ReviewSlice {
  label: string
  value: number
  color: string
}

/** How the window's reviews ended, as slices, leaving out the outcomes with none. */
export function reviewSlices(outcomes: ReviewOutcomes): ReviewSlice[] {
  return [
    { label: 'Approved', value: outcomes.approved, color: 'success' },
    { label: 'Changes requested', value: outcomes.changes_requested, color: 'warning' },
    { label: 'Pending', value: outcomes.pending_or_incomplete, color: 'ink.faint' },
  ].filter((slice) => slice.value > 0)
}

/** Reviews approved without a round of changes, as a whole percent of those decided, or null with none decided. */
export function approvalShare(outcomes: ReviewOutcomes): number | null {
  const decided = outcomes.approved + outcomes.changes_requested
  return decided > 0 ? Math.round((outcomes.approved / decided) * 100) : null
}
