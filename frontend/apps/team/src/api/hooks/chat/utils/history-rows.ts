import type { ChatHistory, TaskMessage, TaskRun } from '@blacksmith/api'

/** What a chat's loaded history holds, oldest first. */
export interface HistoryRows {
  runs: TaskRun[]
  messages: TaskMessage[]
  /** Where the oldest page loaded starts: anything at or before it is on a page not loaded yet. Null when the pages
   *  reach the chat's start. */
  start: string | null
}

/** A chat's pages of history, the newest first as they are read, as one chat, oldest first. */
export function historyRows(pages: readonly ChatHistory[]): HistoryRows {
  const oldestFirst = [...pages].reverse()
  return {
    runs: oldestFirst.flatMap((page) => page.runs),
    messages: oldestFirst.flatMap((page) => page.messages),
    start: pages.at(-1)?.start ?? null,
  }
}
