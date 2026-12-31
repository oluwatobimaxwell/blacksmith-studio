import { useState } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { type TurnItem, type WorkBlock } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { ToolLinesFold } from './tool-lines-fold'
import { ToolStepList } from './tool-step-list'
import { foldLabel } from '../utils/fold-label'

interface Props {
  turn: TurnItem
  block: WorkBlock
  /** The work happening now: its newest call is under way. */
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/**
 * The tool calls between two things the teammate said, folded behind one quiet line saying what they did, or the call
 * under way while they work, as the CLI does; opened, each shows as a compact line on a rail.
 */
export function ToolLines({ turn, block, isLive, selectedId, onSelect }: Props) {
  const [isOpen, setOpen] = useState(false)

  return (
    <Flex direction="column" gap="2px">
      <ToolLinesFold
        label={foldLabel(block.steps, isLive)}
        isLive={isLive}
        isOpen={isOpen}
        onToggle={() => setOpen((open) => !open)}
      />
      {isOpen && (
        <Flex direction="column" gap="1px" borderLeft="1px solid" borderColor="border.subtle" pl="6px" ml="4px">
          <ToolStepList turn={turn} block={block} isLive={isLive} selectedId={selectedId} onSelect={onSelect} />
        </Flex>
      )}
    </Flex>
  )
}
