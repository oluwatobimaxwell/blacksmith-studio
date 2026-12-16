import type { ConversationToolCard } from '@blacksmith/ui-kit'
import { Text } from '@blacksmith/ui-kit'
import { toolCallDetail, toolCallState, type ToolCardView } from '../utils'
import { ToolCardFrame } from './tool-card-frame'

interface ToolCardViewCardProps {
  view: ToolCardView
  card: ConversationToolCard | undefined
  callId: string
  /** What the call was asked to do. */
  input: Record<string, unknown>
}

/** A call a surface gave its own card: the shared running and refused
 *  states, then the surface's card once the call came back. */
export function ToolCardViewCard({ view, card, callId, input }: ToolCardViewCardProps) {
  const state = toolCallState(card)
  if (state === 'working')
    return <>{view.renderWorking?.(input, callId) ?? <ToolCardFrame title={view.working} state={state} />}</>
  if (state === 'failed' || !card) {
    return (
      <ToolCardFrame title={view.failed ?? 'That did not go through'} state="failed">
        <Text fontSize="13px" color="ink.muted">
          {toolCallDetail(card)}
        </Text>
      </ToolCardFrame>
    )
  }
  return <>{view.render(card, callId)}</>
}
