import { differenceInCalendarDays, parseISO, startOfDay } from 'date-fns'
import type { Task } from '@blacksmith/api'
import { isOpenTask } from './is-open-task'
import { REVIEW_RESULT_META } from '@blacksmith/common/utils'

export interface AttentionItem {
  task: Task
  /** Why it needs someone, in a few words. */
  reason: string
  /** Its colour token; danger outranks the rest, and the list is ordered by it. */
  tone: string
}

const DUE_SOON_DAYS = 2

/**
 * The open tasks someone should look at today: blocked, sent back by review, past due, or due within two days. One
 * reason per task, the most pressing, and the worst first.
 */
export function needsAttention(tasks: Task[], now: Date = new Date()): AttentionItem[] {
  const today = startOfDay(now)
  const items: AttentionItem[] = []
  for (const task of tasks) {
    if (!isOpenTask(task)) continue
    const daysLeft = task.due_date ? differenceInCalendarDays(parseISO(task.due_date), today) : null
    if (task.status === 'blocked') items.push({ task, reason: 'Blocked', tone: 'danger' })
    else if (daysLeft !== null && daysLeft < 0) items.push({ task, reason: `Overdue by ${-daysLeft}d`, tone: 'danger' })
    else if (task.latest_review_result === 'changes_requested') {
      const review = REVIEW_RESULT_META.changes_requested
      items.push({ task, reason: review.label, tone: review.tone })
    } else if (daysLeft !== null && daysLeft <= DUE_SOON_DAYS) {
      items.push({ task, reason: daysLeft === 0 ? 'Due today' : `Due in ${daysLeft}d`, tone: 'warning' })
    }
  }
  return items.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'danger' ? -1 : 1))
}
