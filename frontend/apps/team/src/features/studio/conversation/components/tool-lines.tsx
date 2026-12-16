import { useState } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { toolSelection } from '../../side-panel/utils/selection-for'
import { type TurnBlock, type TurnItem } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { ToolLine } from './tool-line'
import { ToolLinesFold } from './tool-lines-fold'
import { foldLabel } from '../utils/fold-label'

interface Props {
  turn: TurnItem
  block: Extract<TurnBlock, { type: 'work' }>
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
  const lastId = block.steps[block.steps.length - 1]?.id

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
          {block.steps.map((step) => (
            <ToolLine
              key={step.id}
              step={step}
              isActive={isLive && step.id === lastId}
              isSelected={selectedId === step.id || selectedId === block.id}
              onOpen={() => onSelect(toolSelection(turn, block, step))}
            />
          ))}
        </Flex>
      )}
    </Flex>
  )
}
