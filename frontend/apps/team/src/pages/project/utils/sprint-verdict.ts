import { differenceInCalendarDays, parseISO, startOfDay } from 'date-fns'
import pluralize from 'pluralize'
import type { Sprint, Task } from '@blacksmith/api'
import type { SprintBurnup } from '@/shared/utils'
import type { StandingTone } from '@/shared/utils/standing-tone'

export type VerdictTone = StandingTone

/** One thing the verdict rests on, in a few words. */
export interface VerdictReason {
  label: string
  tone: VerdictTone
}

export interface SprintVerdict {
  label: 'On track' | 'At risk' | 'Behind'
  tone: VerdictTone
  /** The sprint in one sentence: "14 of 22 tasks done, with 5 days to go." */
  headline: string
  reasons: VerdictReason[]
}

/** Blocked this long, a task is a risk to the sprint rather than a hiccup. */
const BLOCKED_RISK_DAYS = 2
/** How many blocked tasks the reasons name before the rest go unsaid. */
const BLOCKED_NAMED = 2

/** How far done runs ahead (above zero) or behind an even pace, today. */
function aheadBy(burnup: SprintBurnup): number {
  const today = burnup.done.reduce<number>((last, value, index) => (value === null ? last : index), 0)
  return (burnup.done[today] ?? 0) - (burnup.ideal[today] ?? 0)
}

function paceReason(ahead: number): VerdictReason {
  const tasks = Math.round(Math.abs(ahead))
  if (tasks === 0) return { label: 'On an even pace', tone: 'success' }
  return ahead > 0
    ? { label: `${pluralize('task', tasks, true)} ahead of an even pace`, tone: 'success' }
    : { label: `${pluralize('task', tasks, true)} behind an even pace`, tone: tasks > 2 ? 'danger' : 'warning' }
}

function daysLeftPhrase(daysLeft: number): string {
  if (daysLeft <= 0) return 'and it ends today'
  return `with ${pluralize('day', daysLeft, true)} to go`
}

/**
 * Whether the running sprint will reach its goal, said once and with its reasons: its pace against an even one, the
 * tasks blocked long enough to threaten it, and work added since it began. Behind when it is well behind pace or
 * behind with something blocked; at risk when slightly behind or a task has been blocked for days; else on track.
 */
export function sprintVerdict(
  sprint: Sprint,
  tasks: Task[],
  burnup: SprintBurnup,
  now: Date = new Date(),
): SprintVerdict {
  const ahead = aheadBy(burnup)
  const today = startOfDay(now)
  const stuck = tasks
    .filter((task) => task.status === 'blocked')
    .map((task) => ({ task, days: differenceInCalendarDays(today, parseISO(task.updated_at)) }))
    .filter((entry) => entry.days >= BLOCKED_RISK_DAYS)
  const added = tasks.filter(
    (task) => task.status !== 'cancelled' && parseISO(task.created_at) > parseISO(sprint.start_date),
  ).length

  const reasons: VerdictReason[] = [
    paceReason(ahead),
    ...stuck.slice(0, BLOCKED_NAMED).map(({ task, days }) => ({
      label: `${task.code} blocked for ${pluralize('day', days, true)}`,
      tone: 'danger' as const,
    })),
  ]
  if (added > 0) reasons.push({ label: `${pluralize('task', added, true)} added since the start`, tone: 'warning' })

  const done = burnup.done.reduce<number>((most, value) => Math.max(most, value ?? 0), 0)
  const headline = `${done} of ${pluralize('task', burnup.scope, true)} done, ${daysLeftPhrase(differenceInCalendarDays(parseISO(sprint.end_date), today))}.`

  if (ahead < -3 || (ahead < -1 && stuck.length > 0)) return { label: 'Behind', tone: 'danger', headline, reasons }
  if (ahead < -1 || stuck.length > 0) return { label: 'At risk', tone: 'warning', headline, reasons }
  return { label: 'On track', tone: 'success', headline, reasons }
}
