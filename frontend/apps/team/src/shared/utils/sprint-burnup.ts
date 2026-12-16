import { addDays, differenceInCalendarDays, endOfDay, format, isAfter, parseISO, startOfDay } from 'date-fns'
import type { Task } from '@blacksmith/api'

export interface SprintBurnup {
  /** One label per day of the sprint, "Nov 23". */
  days: string[]
  /** Tasks done by the end of each day, up to today; null after it, so the line stops where the sprint is. */
  done: (number | null)[]
  /** An even pace from nothing to every task in scope by the last day. */
  ideal: number[]
  /** Tasks in scope: everything not cancelled. */
  scope: number
}

/** The sprint's work done day by day against an even pace, read off when each task was finished. */
export function sprintBurnup(tasks: Task[], startIso: string, endIso: string, now: Date = new Date()): SprintBurnup {
  const start = startOfDay(parseISO(startIso))
  const total = Math.max(1, differenceInCalendarDays(parseISO(endIso), start) + 1)
  const inScope = tasks.filter((task) => task.status !== 'cancelled')
  const finished = inScope
    .filter((task) => task.status === 'done' && task.completed_at)
    .map((task) => parseISO(task.completed_at as string))
  const scope = inScope.length

  const days: string[] = []
  const done: (number | null)[] = []
  const ideal: number[] = []
  for (let index = 0; index < total; index += 1) {
    const day = addDays(start, index)
    days.push(format(day, 'MMM d'))
    ideal.push(total === 1 ? scope : Math.round(((scope * index) / (total - 1)) * 10) / 10)
    done.push(isAfter(day, now) ? null : finished.filter((at) => !isAfter(at, endOfDay(day))).length)
  }
  return { days, done, ideal, scope }
}
