import type { ReactNode } from 'react'
import { useStudioPanelFor } from '../hooks/use-studio-panel-for'
import type { StudioPanelKind } from '../utils/studio-panel-kind'
import { StudioPanelFrame } from './studio-panel-frame'

interface Props {
  kind: StudioPanelKind
  /** The page beside the panel. */
  children: ReactNode
}

/** A page with the agent's plain chat of its kind beside it, for the project open now and for whoever may use it; anyone
 *  else gets the page alone. Within it, `useOpenStudioPanel` brings the panel out. */
export function StudioPanel({ kind, children }: Props) {
  const { projectId, hasPanel, panel } = useStudioPanelFor(kind)
  if (!hasPanel) return <>{children}</>
  return (
    <StudioPanelFrame projectId={projectId} panel={panel}>
      {children}
    </StudioPanelFrame>
  )
}
