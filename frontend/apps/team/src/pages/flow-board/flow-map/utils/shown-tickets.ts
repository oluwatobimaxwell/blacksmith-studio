import type { Task } from '@blacksmith/api'
import { STAGE_TICKETS_SHOWN } from './flow-map-constants'

/** The tickets a stage lists, and how many more it holds than it lists. */
export function shownTickets(tasks: readonly Task[]): { shown: Task[]; more: number } {
  return { shown: tasks.slice(0, STAGE_TICKETS_SHOWN), more: Math.max(tasks.length - STAGE_TICKETS_SHOWN, 0) }
}
