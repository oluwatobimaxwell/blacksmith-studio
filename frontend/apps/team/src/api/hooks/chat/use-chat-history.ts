import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import type { ChatHistory } from '@blacksmith/api'
import { useIsMadeChat } from '@/stores'
import { chatOwnerId, type ChatTarget } from './chat-target'
import { chatEndpoints } from './chat-endpoints'
import { historyRows } from './utils/history-rows'

/** How many turns a page of a chat's history holds, with what was said among them. */
const TURNS = 20
const NO_PAGES: readonly ChatHistory[] = []

/** The chat's turns and what was said among them, oldest first, its newest turns first and older ones a page at a
 *  time. Asked only once the chat is made, and not polled: changes arrive on the socket. A ticket's messages are its
 *  current chat's, and none for anyone but that chat's owner. */
export function useChatHistory(target: ChatTarget) {
  const api = chatEndpoints(target)
  const isMade = useIsMadeChat(chatOwnerId(target))
  const query = useInfiniteQuery({
    queryKey: api.historyKey,
    queryFn: ({ pageParam, signal }) =>
      api.history(pageParam ? { turns: TURNS, upto: pageParam } : { turns: TURNS }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (page: ChatHistory) => page.start,
    enabled: isMade,
  })
  const rows = useMemo(() => historyRows(query.data?.pages ?? NO_PAGES), [query.data])
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  const older = useMemo(
    () => ({
      hasOlder: hasNextPage,
      isFetching: isFetchingNextPage,
      onLoad: () => {
        if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
      },
    }),
    [hasNextPage, isFetchingNextPage, fetchNextPage],
  )
  return { ...rows, isLoading: query.isLoading, older }
}
