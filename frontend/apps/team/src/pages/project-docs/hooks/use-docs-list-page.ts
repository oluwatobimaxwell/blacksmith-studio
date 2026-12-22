import { useStateParam } from '@/shared/hooks'
import { DOCS_SHOW_PARAM, DOCS_TYPE_PARAM } from '../utils'

/** The docs list, as the address narrows it: every doc or only the unread ones, of any type or of one. */
export function useDocsListPage() {
  const [show] = useStateParam<string>(DOCS_SHOW_PARAM.key, '')
  const [type, setType] = useStateParam<string>(DOCS_TYPE_PARAM, '')
  return { onlyUnread: show === DOCS_SHOW_PARAM.unread, type, setType }
}
