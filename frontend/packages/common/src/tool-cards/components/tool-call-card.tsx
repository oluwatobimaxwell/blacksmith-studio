import { ListChecks } from 'lucide-react'
import type { ConversationToolCard } from '@blacksmith/ui-kit'
import { ChatCardAction } from '@blacksmith/ui-kit'
import { toolCallDetail, toolCallTitle, type CardTool, type ToolCallState } from '../utils'
import { ToolCardFrame } from './tool-card-frame'

interface ToolCallCardProps {
  tool: CardTool
  state: ToolCallState
  card: ConversationToolCard | undefined
  onOpen: () => void
}

/** What an agent's tool call did, in the thread, and the way into its details. */
export function ToolCallCard({ tool, state, card, onOpen }: ToolCallCardProps) {
  return (
    <ToolCardFrame
      icon={ListChecks}
      state={state}
      title={toolCallTitle(tool, state, card)}
      description={state === 'failed' && toolCallDetail(card)}
      footer={<ChatCardAction onClick={onOpen}>Details</ChatCardAction>}
    />
  )
}
