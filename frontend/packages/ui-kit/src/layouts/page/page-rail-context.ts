import { createContext, useContext } from 'react'

/** Whether content sits in a `Page`'s rail, which already sets its width and padding: a section page shown in one adds
 *  neither again. */
export const PageRailContext = createContext(false)

export function useIsInPageRail(): boolean {
  return useContext(PageRailContext)
}
