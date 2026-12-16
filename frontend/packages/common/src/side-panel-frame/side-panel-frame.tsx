import type { ReactNode } from 'react'
import { SplitScreen } from '@blacksmith/ui-kit'
import type { SidePanel } from './side-panel'

interface SidePanelFrameProps {
  /** Absent, the flow fills the window alone. */
  panel?: SidePanel
  /** How tall the flow's header stands, so the panel's header lines up with it. */
  headerHeight: string
  /** The flow, given whether it shares the window: alone it takes the whole height itself. */
  children: (hasPanel: boolean) => ReactNode
}

/** A full-window flow with a panel beside it, header to bottom, when it has one. */
export function SidePanelFrame({ panel, headerHeight, children }: SidePanelFrameProps) {
  if (!panel) return <>{children(false)}</>
  return (
    <SplitScreen
      h="100dvh"
      isOpen={panel.isOpen}
      onClose={panel.onClose}
      rightWidth={panel.width}
      persistWidthKey={panel.persistWidthKey}
      rightHeader={panel.header}
      rightHeaderHeight={headerHeight}
      right={panel.isOpen ? panel.content : null}
    >
      {children(true)}
    </SplitScreen>
  )
}
