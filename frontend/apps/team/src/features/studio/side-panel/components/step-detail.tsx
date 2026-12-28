import type { StudioBranch } from '../../utils/studio-branch'
import type { PanelSelection } from '../hooks/use-side-panel'
import { CommandDetail } from './command-detail'
import { EditDetail } from './edit-detail'
import { SubAgentTranscript } from './sub-agent-transcript'
import { WorkDetail } from './work-detail'

interface Props {
  /** Whose branch its files and commands are read from; none in a chat that changes no code, which has neither. */
  work: StudioBranch | null
  selection: PanelSelection
  onOpen: (selection: PanelSelection) => void
}

/** Whatever was picked in the chat, in full. */
export function StepDetail({ work, selection, onOpen }: Props) {
  switch (selection.type) {
    case 'work':
      return <WorkDetail selection={selection} onOpen={onOpen} />
    case 'edit':
      return work && <EditDetail work={work} selection={selection} />
    case 'command':
      return work && <CommandDetail target={work.target} selection={selection} />
    case 'sub-agent':
      return <SubAgentTranscript item={selection.item} onOpen={onOpen} />
  }
}
