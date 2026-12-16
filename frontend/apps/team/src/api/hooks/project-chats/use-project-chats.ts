import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { aiConversationsListInfiniteOptions, ConversationKindEnum, type Conversation } from '@blacksmith/api'
import { nextPage } from '@blacksmith/common/utils'

const NONE: readonly Conversation[] = []
const PAGE_SIZE = 20

/** The person's plain chats with the agent on the project, the latest active first, a page at a time; read only while
 *  `isEnabled`. */
export function useProjectChats(projectId: string, isEnabled = true) {
  const query = useInfiniteQuery({
    ...aiConversationsListInfiniteOptions({
      query: { kind: ConversationKindEnum.PROJECT_CHAT, project_id: projectId, page_size: PAGE_SIZE },
    }),
    enabled: !!projectId && isEnabled,
    initialPageParam: 1,
    getNextPageParam: nextPage,
  })
  const chats = useMemo(() => query.data?.pages.flatMap((page) => page.results) ?? NONE, [query.data])
  return {
    chats,
    isLoading: query.isLoading,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  }
}
