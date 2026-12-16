import type { InfiniteData } from '@tanstack/react-query'
import type { Message, PaginatedMessageList } from '@blacksmith/api'

type Thread = InfiniteData<PaginatedMessageList>

/** `thread` with `message` in it: replaced where it already is, otherwise first on the newest page. */
export function upsertMessage(thread: Thread | undefined, message: Message): Thread | undefined {
  const [newest, ...older] = thread?.pages ?? []
  if (!thread || !newest) return thread

  const isKnown = thread.pages.some((page) => page.results.some((m) => m.id === message.id))
  if (isKnown) {
    return {
      ...thread,
      pages: thread.pages.map((page) => ({
        ...page,
        results: page.results.map((m) => (m.id === message.id ? message : m)),
      })),
    }
  }
  return {
    ...thread,
    pages: [{ ...newest, results: [message, ...newest.results], count: newest.count + 1 }, ...older],
  }
}
