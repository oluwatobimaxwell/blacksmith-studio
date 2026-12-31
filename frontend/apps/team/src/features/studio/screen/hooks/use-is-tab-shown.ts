import { useContext } from 'react'
import { TabShownContext } from '../components/pane/tab-shown-context'

/** Whether the page is in the tab shown, so what it answers across the window, such as its keys, it answers only then:
 *  a kept tab is drawn hidden while another is shown. */
export function useIsTabShown(): boolean {
  return useContext(TabShownContext)
}
