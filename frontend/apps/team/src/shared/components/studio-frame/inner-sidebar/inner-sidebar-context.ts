import { createContext, useContext } from 'react'
import type { InnerSidebarState } from './hooks/use-inner-sidebar-state'

/** Shared by the studio's rail, which shows a folded sidebar and picks whose, and the sidebar drawn in the frame. */
export const InnerSidebarContext = createContext<InnerSidebarState | null>(null)

/** The inner sidebar's fold, peek and the page it shows; none outside a studio. */
export function useInnerSidebar(): InnerSidebarState | null {
  return useContext(InnerSidebarContext)
}
