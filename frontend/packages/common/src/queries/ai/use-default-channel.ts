import { useMemo } from 'react'
import { aiConversationsListOptions, useApiQuery } from '@blacksmith/api'

/** One of the channels every project is seeded with, found by its
 *  title. Help and planning share one list query, so asking for both
 *  on a page costs one request. */
export function useDefaultChannel(projectId: string | undefined, title: string) {
  const query = useApiQuery({
    ...aiConversationsListOptions({
      query: {
        kind: 'channel',
        project_id: projectId ?? '',
        status: 'open',
        page_size: 50,
      },
    }),
    enabled: !!projectId,
  })

  const channel = useMemo(() => query.data?.results.find((c) => c.title === title) ?? null, [query.data, title])

  return { channel, isLoading: query.isLoading }
}
