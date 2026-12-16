import { keepPreviousData } from '@tanstack/react-query'
import { useApiQuery } from '@blacksmith/api'
import { runSearch } from './search-client'
import type { SearchRequest, SearchResponse } from './types'

export function searchQueryKey(request: SearchRequest) {
  return [{ _id: 'federatedSearch', ...request }] as const
}

/**
 * One query for both surfaces. The palette and the overlay ask the
 * same question with different limits, so a hit already fetched for
 * the palette is served from cache when the overlay opens on it.
 *
 * `keepPreviousData` is the whole feel of the thing: without it every
 * keystroke empties the list and the layout collapses and reflows.
 * With it the previous answer stays on screen, dimmed, until the next
 * one is ready.
 */
export function useSearch(request: SearchRequest, isEnabled = true) {
  return useApiQuery<SearchResponse>({
    queryKey: searchQueryKey(request),
    queryFn: () => runSearch(request),
    // No project means no fence, and an unfenced search is one the
    // endpoint would refuse. Better not to ask.
    enabled: isEnabled && !!request.projectId && request.q.trim().length > 0,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}
