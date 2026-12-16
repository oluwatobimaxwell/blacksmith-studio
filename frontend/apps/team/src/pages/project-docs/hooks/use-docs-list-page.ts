import { useStateParam } from '@/shared/hooks'
import { DOCS_SHOW_PARAM } from '../utils'

/** The docs list: every doc, or only the unread ones when the address asks. */
export function useDocsListPage() {
  const [show] = useStateParam<string>(DOCS_SHOW_PARAM.key, '')
  return { onlyUnread: show === DOCS_SHOW_PARAM.unread }
}
