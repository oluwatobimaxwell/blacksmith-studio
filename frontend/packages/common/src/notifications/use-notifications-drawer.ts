import { useCallback } from 'react'
import { useStateParams } from '../hooks/use-state-params'
import { useNotificationsUnreadCount } from './use-notifications-unread-count'

const PARAMS = { notifications: '' }

/** The notifications drawer on pages outside a project: open in the
 *  URL, as the project home's panel is, so a link can open it. */
export function useNotificationsDrawer() {
  const [params, setParams] = useStateParams(PARAMS)
  const { count } = useNotificationsUnreadCount()
  const isOpen = params.notifications === '1'

  const close = useCallback(() => setParams({ notifications: undefined }), [setParams])
  const toggle = useCallback(() => setParams({ notifications: isOpen ? undefined : '1' }), [setParams, isOpen])

  return { isOpen, count, close, toggle }
}
