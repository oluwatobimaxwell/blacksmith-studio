import type { PanelSelection, SidePanel } from '../hooks/use-side-panel'
import { type StudioBranch } from '../../utils/studio-branch'
import { PreviewStepsProvider } from '../../conversation/components/preview-step/preview-steps-provider'
import { StepView } from './step-view'

interface Props {
  /** Whose work, a ticket's or a chat's, and its branch. */
  work: StudioBranch | null
  panel: SidePanel
  selection: PanelSelection
  /** The chat's project, for the cards a stage agent's transcript holds; none in a chat that has no stage agents. */
  projectId?: string
}

/** A step picked in the chat, in its own tab beside it; the tab's close goes back to the tab it covered. A stage
 *  agent's transcript reads the chat's previews, as its cards do in the chat. */
export function StepPanel({ work, panel, selection, projectId }: Props) {
  const view = <StepView work={work} selection={selection} onOpen={panel.open} />
  if (!work || !projectId) return view
  return (
    <PreviewStepsProvider projectId={projectId} target={work.target} work={work}>
      {view}
    </PreviewStepsProvider>
  )
}
