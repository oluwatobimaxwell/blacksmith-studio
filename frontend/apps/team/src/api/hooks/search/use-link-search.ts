import { searchLinkRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** What a link points at, as its preview card shows it: read by the server, which keeps it a day. Held for the visit,
 *  so scrolling past the same link again asks nothing. */
export function useLinkSearch(url: string | null) {
  return useApiQuery({
    ...searchLinkRetrieveOptions({ query: { url: url ?? '' } }),
    enabled: url !== null,
    staleTime: Infinity,
    retry: false,
  })
}
