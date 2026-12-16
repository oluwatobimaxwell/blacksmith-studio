import { ActionDock, BlockDockTools, type BlockDockState } from '@blacksmith/ui-kit'
import { AskAgent } from '../../../components/ask-agent'
import type { AskAgentBoxState } from '../../../hooks/use-ask-agent-box'

interface Props {
  dock: BlockDockState
  ask: AskAgentBoxState
}

/** A doc's floating bar: putting in a table, media, a list or any block, more (counts, font, undo, redo, copy),
 *  and asking the agent for a change. Formatting stays over the selected text; saving shows in the title bar. */
export function DocDock({ dock, ask }: Props) {
  return (
    <ActionDock>
      <BlockDockTools dock={dock} />
      <AskAgent box={ask} />
    </ActionDock>
  )
}
