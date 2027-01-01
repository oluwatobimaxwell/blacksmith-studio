import { toolSelection } from '../../side-panel/utils/selection-for'
import { type TurnItem, type WorkBlock } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { ToolLine } from './tool-line'

interface Props {
  turn: TurnItem
  block: WorkBlock
  /** The work happening now: its newest call is under way. */
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** A run of tool calls as compact lines, the newest marked while it runs; each opens in the side panel. */
export function ToolStepList({ turn, block, isLive, selectedId, onSelect }: Props) {
  const lastId = block.steps[block.steps.length - 1]?.id
  return (
    <>
      {block.steps.map((step) => (
        <ToolLine
          key={step.id}
          step={step}
          isActive={isLive && step.id === lastId}
          isSelected={selectedId === step.id || selectedId === block.id}
          onOpen={() => onSelect(toolSelection(turn, block, step))}
        />
      ))}
    </>
  )
}
