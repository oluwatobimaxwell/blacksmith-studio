import type { Task } from '@blacksmith/api'

/** How many of each an unstarted chat offers under its box. */
export const CHAT_RECENT_SHOWN = 3

/** What waits on the reader that a chat can take: the tickets, worst first, a few. */
export function chatRecentTickets<T extends { task?: Task }>(needs: readonly T[]): (T & { task: Task })[] {
  return needs.filter((need): need is T & { task: Task } => Boolean(need.task)).slice(0, CHAT_RECENT_SHOWN)
}
