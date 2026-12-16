import { createContext, useContext } from 'react'
import type { SplitScreenProps } from '../split-screen'

/** What an open panel asks of the host: how wide it opens, where its width is kept, and its background. */
export interface HostedPanelSpec {
  width?: SplitScreenProps['rightWidth']
  persistWidthKey?: string
  bg?: string
}

export interface PanelHostValue {
  /** Where the open panel draws itself; null until the host's column has mounted. */
  target: HTMLElement | null
  /** The panel showing: the one opened last of those open. */
  activeId: string | null
  /** The panel's header height, to line up with the bar beside it. */
  headerHeight?: string
  claim: (id: string, spec: HostedPanelSpec) => void
  release: (id: string) => void
}

export const PanelHostContext = createContext<PanelHostValue | null>(null)

/** The frame's panel host, or null outside one. */
export function usePanelHost(): PanelHostValue | null {
  return useContext(PanelHostContext)
}
