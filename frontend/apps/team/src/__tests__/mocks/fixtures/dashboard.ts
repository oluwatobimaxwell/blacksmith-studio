import type { ProjectDashboard, ThroughputPoint } from '@blacksmith/api'
import { SPRINT_ID } from './sprints'

const throughput = (rows: [string, number, number, number][]): ThroughputPoint[] =>
  rows.map(([bucket, tasks_started, tasks_shipped, prs_merged]) => ({
    bucket,
    tasks_started,
    tasks_shipped,
    prs_merged,
  }))

/** A busy fortnight: two sprints on the chart, PRs flowing, a mix of
 *  review outcomes, and a sprint in flight. */
export function buildDashboard(overrides: Partial<ProjectDashboard> = {}): ProjectDashboard {
  return {
    date_from: '2026-08-08',
    date_to: '2026-08-12',
    granularity: 'day',
    delivery: {
      sprints_completed: 2,
      tasks_planned: 26,
      tasks_shipped: 27,
      velocity: [
        {
          sprint_id: 'sprint-uuid-4',
          number: 4,
          code: 'S4',
          name: 'Foundations',
          status: 'completed',
          start_date: '2026-08-01',
          end_date: '2026-08-14',
          planned: 14,
          shipped: 12,
        },
        {
          sprint_id: SPRINT_ID,
          number: 5,
          code: 'S5',
          name: 'Payments',
          status: 'active',
          start_date: '2026-08-24',
          end_date: '2026-09-07',
          planned: 12,
          shipped: 3,
        },
      ],
    },
    code: {
      prs_opened: 31,
      prs_merged: 25,
      review_outcomes: { approved: 18, changes_requested: 9, pending_or_incomplete: 2 },
    },
    flow: {
      cycle_time: { median_hours: 26.5, p90_hours: 71, sample_size: 27 },
      wip: {
        active_sprints: 1,
        todo: 6,
        in_progress: 3,
        in_review: 2,
        blocked: 1,
      },
      stage_time: [
        { status: 'todo', median_hours: 18, p90_hours: 52, sample_size: 24 },
        { status: 'in_progress', median_hours: 6.5, p90_hours: 20, sample_size: 22 },
        { status: 'in_review', median_hours: 3, p90_hours: 14, sample_size: 21 },
      ],
      throughput: throughput([
        ['2026-08-08', 2, 1, 1],
        ['2026-08-09', 1, 2, 0],
        ['2026-08-10', 0, 0, 2],
        ['2026-08-11', 3, 1, 1],
        ['2026-08-12', 1, 3, 2],
      ]),
    },
    deploys: {
      environment: 'Production',
      figures: {
        deploys: 6,
        per_week: 8.4,
        finished: 6,
        failed: 1,
        failure_rate: 17,
        go_live_median_seconds: 150,
        go_live_p90_seconds: 240,
        restore_median_seconds: 1800,
        restores: 1,
        is_down: false,
      },
    },
    ...overrides,
  }
}

/** The same window with nothing in it: a project that has not moved. */
export function buildQuietDashboard(): ProjectDashboard {
  return buildDashboard({
    delivery: { sprints_completed: 0, tasks_planned: 0, tasks_shipped: 0, velocity: [] },
    code: {
      prs_opened: 0,
      prs_merged: 0,
      review_outcomes: { approved: 0, changes_requested: 0, pending_or_incomplete: 0 },
    },
    flow: {
      cycle_time: { median_hours: null, p90_hours: null, sample_size: 0 },
      wip: null,
      stage_time: [],
      throughput: throughput([
        ['2026-08-08', 0, 0, 0],
        ['2026-08-09', 0, 0, 0],
        ['2026-08-10', 0, 0, 0],
      ]),
    },
  })
}
