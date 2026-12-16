import { useCallback } from 'react'
import { useStateParams } from '../../hooks/use-state-params'

const PARAMS = { notifications: '', info: '', infoTab: '' }

/** Whether the notifications panel is open on the project home. In the
 *  URL like the info panel, so a refresh or a shared link keeps it;
 *  opening it shuts the info panel in the same write. */
export function useNotificationsPanel() {
  const [params, setParams] = useStateParams(PARAMS)
  const isOpen = params.notifications === '1'

  const open = useCallback(() => setParams({ notifications: '1', info: undefined, infoTab: undefined }), [setParams])
  const close = useCallback(() => setParams({ notifications: undefined }), [setParams])

  return { isOpen, open, close }
}
