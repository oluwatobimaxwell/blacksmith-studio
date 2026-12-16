import { useCallback } from 'react'
import type { ToolUseRenderer } from '@blacksmith/ui-kit'
import { ToolCallCard } from '../components/tool-call-card'
import { ToolCardViewCard } from '../components/tool-card-view'
import { isCardTool, toolCallState, type ToolCardView } from '../utils'

interface UseToolCardRendererOptions {
  /** Opens a task tool's details. */
  onOpenCall?: (callId: string) => void
  /** Cards a surface draws for its own tools, by tool name. Module-level,
   *  so the renderer keeps its identity. */
  views?: Readonly<Record<string, ToolCardView>>
}

/**
 * The `renderToolUse` a conversation surface uses for an agent's tool
 * calls: the surface's own card for a tool it knows, the task card for the
 * task tools, and nothing for the rest. Live through the websocket: a
 * call's result arrives as its message is sent again.
 */
export function useToolCardRenderer({ onOpenCall, views }: UseToolCardRendererOptions): ToolUseRenderer {
  return useCallback<ToolUseRenderer>(
    (block, message) => {
      const card = message.toolCards?.[block.id]
      const view = views?.[block.name]
      if (view) return <ToolCardViewCard view={view} card={card} callId={block.id} input={block.input} />
      if (!isCardTool(block.name) || !onOpenCall) return null
      return (
        <ToolCallCard tool={block.name} state={toolCallState(card)} card={card} onOpen={() => onOpenCall(block.id)} />
      )
    },
    [onOpenCall, views],
  )
}
