import { memo } from 'react'
import { ArrowRight, Bot } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import { subAgentLastWords, subAgentStatus, subAgentTitle } from '../../utils/sub-agent-state'
import { SUB_AGENT_STATUS_BADGE } from '../../utils/sub-agent-status-badge'
import type { SubAgentItem } from '../../utils/timeline-types'

interface Props {
  item: SubAgentItem
  isSelected: boolean
  onSelect: (selection: PanelSelection) => void
}

/** A stage agent's part in the chat, as one card: who Flow asked and what, how it stands, and what it last said. Its
 *  whole transcript opens in the panel. */
export const SubAgentCard = memo(function SubAgentCard({ item, isSelected, onSelect }: Props) {
  const lastWords = subAgentLastWords(item)
  return (
    <ChatCard
      icon={Bot}
      title={subAgentTitle(item)}
      description={item.flow.asked}
      status={<ChatCardStatus {...SUB_AGENT_STATUS_BADGE[subAgentStatus(item)]} />}
      borderColor={isSelected ? 'border.strong' : undefined}
      footer={
        <ChatCardAction
          onClick={() => onSelect({ type: 'sub-agent', id: item.id, item })}
          rightIcon={<ArrowRight size={12} aria-hidden />}
        >
          Open transcript
        </ChatCardAction>
      }
    >
      {lastWords && (
        <ChatCardRow>
          <Text fontSize="13px" color="ink.muted" noOfLines={3}>
            {lastWords}
          </Text>
        </ChatCardRow>
      )}
    </ChatCard>
  )
})
