import type { ProjectDashboard, SprintVelocity, ThroughputPoint } from '@blacksmith/api'
import { LEDGER } from './ids'
import { deployFigures } from './infrastructure/deploys'

const sprint = (
  number: number,
  name: string,
  start: string,
  end: string,
  planned: number,
  shipped: number,
  status = 'completed',
): SprintVelocity =>
  ({
    sprint_id: number === 7 ? LEDGER.sprintId : `s${number}`,
    number,
    code: `S${number}`,
    name,
    status,
    start_date: start,
    end_date: end,
    planned,
    shipped,
  }) as SprintVelocity

/** Ledger's sprints so far, two weeks each: planning got closer to what ships, and more ships. */
export const LEDGER_VELOCITY = [
  sprint(1, 'First invoice', '2026-08-21', '2026-09-04', 9, 6),
  sprint(2, 'Clients and logos', '2026-09-04', '2026-09-18', 11, 8),
  sprint(3, 'Card payments', '2026-09-18', '2026-10-02', 12, 10),
  sprint(4, 'Recurring invoices', '2026-10-02', '2026-10-16', 12, 11),
  sprint(5, 'Client portal', '2026-10-30', '2026-11-13', 14, 13),
  sprint(6, 'Cash forecast', '2026-11-13', '2026-11-27', 15, 15),
  sprint(7, 'Invoices that pay themselves', '2026-11-27', '2026-12-11', 16, 6, 'active'),
]

const DAY = 86_400_000

/** A repeatable run of numbers from 0 to 1, so every capture draws the same chart. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648
    return state / 2_147_483_648
  }
}

/** One point a day over the window: weekdays busy and uneven, weekends quiet. */
function throughput(dateFrom: string, dateTo: string, scale: number): ThroughputPoint[] {
  const next = seeded(Date.parse(dateFrom) / DAY)
  const points: ThroughputPoint[] = []
  for (let at = Date.parse(dateFrom); at <= Date.parse(dateTo); at += DAY) {
    const weekday = new Date(at).getUTCDay() % 6 !== 0
    const busy = (most: number) => (weekday ? Math.round(next() * most * scale) : next() > 0.8 ? 1 : 0)
    points.push({
      bucket: new Date(at).toISOString().slice(0, 10),
      tasks_started: busy(3),
      tasks_shipped: busy(2.6),
      prs_merged: busy(2.4),
    })
  }
  return points
}

/** Ledger's delivery over a window: the latest month well ahead of the one before, which is read for comparison. */
export function ledgerDashboard(dateFrom: string, dateTo: string): ProjectDashboard {
  const isEarlier = Date.parse(dateTo) < Date.parse('2026-11-15')
  const scale = isEarlier ? 0.7 : 1
  return {
    date_from: dateFrom,
    date_to: dateTo,
    granularity: 'day',
    delivery: {
      sprints_completed: isEarlier ? 2 : 2,
      tasks_planned: isEarlier ? 26 : 29,
      tasks_shipped: isEarlier ? 21 : 31,
      velocity: LEDGER_VELOCITY,
    },
    code: {
      prs_opened: isEarlier ? 27 : 34,
      prs_merged: isEarlier ? 22 : 31,
      review_outcomes: isEarlier
        ? { approved: 14, changes_requested: 9, pending_or_incomplete: 1 }
        : { approved: 24, changes_requested: 7, pending_or_incomplete: 3 },
    },
    flow: {
      cycle_time: isEarlier
        ? { median_hours: 38, p90_hours: 96, sample_size: 21 }
        : { median_hours: 22, p90_hours: 61, sample_size: 31 },
      wip: {
        active_sprints: 1,
        todo: 3,
        in_progress: 3,
        in_review: 1,
        blocked: 1,
      },
      stage_time: [
        { status: 'todo', median_hours: 20, p90_hours: 64, sample_size: 28 },
        { status: 'in_progress', median_hours: 5, p90_hours: 18, sample_size: 27 },
        { status: 'in_review', median_hours: 2.5, p90_hours: 11, sample_size: 26 },
        { status: 'qa', median_hours: 9, p90_hours: 30, sample_size: 12 },
      ],
      throughput: throughput(dateFrom, dateTo, scale),
    },
    deploys: {
      environment: 'Production',
      figures: deployFigures(dateTo),
    },
  } as ProjectDashboard
}
