import { createContext } from 'react'

/** Whether the tab a page is drawn in is the one shown: false for a kept tab drawn hidden behind another
 *  (`KeptTabs`), and true everywhere else. */
export const TabShownContext = createContext(true)
