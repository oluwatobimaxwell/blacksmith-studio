import { useLinkSearch } from '@/api/hooks/search'
import { firstLinkOf } from '../utils/first-link'

/** The preview of the first link in a message, once the server has read it; none while it reads, or for a page with
 *  nothing to show. */
export function useLinkPreview(text: string) {
  const { data } = useLinkSearch(firstLinkOf(text))
  return data?.preview ?? null
}
