import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import type { DesignNoteStateEnum } from '@blacksmith/api'
import { FoldingGroup } from '@/shared/components/folding-group'
import { DESIGN_NOTE_STATES } from '../../utils/design-note-states'

interface Props {
  state: DesignNoteStateEnum
  heading: string
  count: number
  children: ReactNode
}

/** One state's notes, design notes or review comments, under a band that folds, as the task list draws its lanes.
 *  Resolved ones start folded. */
export function NoteGroup({ state, heading, count, children }: Props) {
  const look = DESIGN_NOTE_STATES[state]
  return (
    <FoldingGroup
      label={heading}
      icon={<Box aria-hidden w="6px" h="6px" borderRadius="full" bg={look.dot} />}
      count={count}
      defaultIsOpen={!look.folds}
    >
      {children}
    </FoldingGroup>
  )
}
