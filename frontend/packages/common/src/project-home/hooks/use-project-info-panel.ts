import { useCallback } from 'react'
import { useStateParams } from '../../hooks/use-state-params'

/** The project tab every info panel opens on. */
export const PROJECT_INFO_TAB = 'project'

const PARAMS = { info: '', infoTab: PROJECT_INFO_TAB, notifications: '' }

/** Whether the project info panel is open, and on which tab. In the
 *  URL like the view, so a refresh or a shared link keeps both; the
 *  project tab is the default and never shows in it. */
export function useProjectInfoPanel() {
  const [params, setParams] = useStateParams(PARAMS)
  const isOpen = params.info === '1'

  // Opening it shuts the notifications in the same write: the two
  // share the home's side slot, and two writes in a row would race.
  const open = useCallback(
    (tab?: string) => setParams({ info: '1', infoTab: tab, notifications: undefined }),
    [setParams],
  )
  const close = useCallback(() => setParams({ info: undefined, infoTab: undefined }), [setParams])
  const toggle = useCallback(() => (isOpen ? close() : open()), [isOpen, open, close])
  const setTab = useCallback((tab: string) => setParams({ infoTab: tab }), [setParams])

  return { isOpen, tab: params.infoTab, open, close, toggle, setTab }
}
