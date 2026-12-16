import type { PanelSelection, SidePanel } from '../hooks/use-side-panel'
import { type StudioBranch } from '../../utils/studio-branch'
import { StepView } from './step-view'

interface Props {
  /** Whose work, a ticket's or a chat's, and its branch. */
  work: StudioBranch | null
  panel: SidePanel
  selection: PanelSelection
}

/** A step picked in the chat, in its own tab beside it; the tab's close goes back to the tab it covered. */
export function StepPanel({ work, panel, selection }: Props) {
  return <StepView work={work} selection={selection} onOpen={panel.open} />
}
