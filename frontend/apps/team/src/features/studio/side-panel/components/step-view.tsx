import { Flex } from '@blacksmith/ui-kit'
import type { StudioBranch } from '../../utils/studio-branch'
import type { PanelSelection } from '../hooks/use-side-panel'
import { StepDetail } from './step-detail'
import { StepHeader } from './step-header'

interface Props {
  /** Whose chat, and the branch its files are read from. */
  work: StudioBranch | null
  selection: PanelSelection
  onOpen: (selection: PanelSelection) => void
  /** Back to where the step was opened from; none where it opens in a tab, which closes it. */
  onClose?: () => void
  closeLabel?: string
}

/** A step picked in the chat, in full, over whatever the panel held; an edit or command opened from a work
 *  card goes back to it. In a tab, which names it, the header shows only to go back to that work. A command's
 *  terminal fills it edge to edge. */
export function StepView({ work, selection, onOpen, onClose, closeLabel = 'Close' }: Props) {
  const back = selection.type === 'edit' || selection.type === 'command' ? selection.back : undefined
  const onBack = back ? () => onOpen(back) : onClose
  return (
    <Flex direction="column" h="full" minH={0}>
      {onBack && (
        <StepHeader selection={selection} onBack={onBack} backLabel={back ? 'Back to all steps' : closeLabel} />
      )}
      <Flex direction="column" flex={1} minH={0} overflowY="auto" p={selection.type === 'command' ? 0 : 'lg'}>
        <StepDetail work={work} selection={selection} onOpen={onOpen} />
      </Flex>
    </Flex>
  )
}
