import { memo } from 'react'
import { Bot } from 'lucide-react'
import { ChatStep, ChatStepAction, Text } from '@blacksmith/ui-kit'
import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import { subAgentLastWords, subAgentStatus, subAgentTitle } from '../../utils/sub-agent-state'
import { SUB_AGENT_STATUS_BADGE } from '../../utils/sub-agent-status-badge'
import { standingBesideBox } from '../../utils/standing-beside-box'
import { useStageBox } from '../stage-box-context'
import type { SubAgentItem } from '../../utils/timeline-types'

interface Props {
  item: SubAgentItem
  isSelected: boolean
  onSelect: (selection: PanelSelection) => void
}

/** A stage agent's part in the chat, as one line: who Flow asked and how it stands; opened, what it was asked and what
 *  it last said. Its whole transcript opens in the panel. */
export const SubAgentCard = memo(function SubAgentCard({ item, isSelected, onSelect }: Props) {
  const lastWords = subAgentLastWords(item)
  const box = useStageBox()
  return (
    <ChatStep
      icon={Bot}
      title={
        <Text as="span" color={isSelected ? 'ink' : 'inherit'}>
          {subAgentTitle(item)}
        </Text>
      }
      standing={standingBesideBox(SUB_AGENT_STATUS_BADGE[subAgentStatus(item)], box?.itemId === item.id)}
      actions={
        <ChatStepAction onClick={() => onSelect({ type: 'sub-agent', id: item.id, item })}>Transcript</ChatStepAction>
      }
    >
      {item.flow.asked && (
        <Text fontSize="12.5px" color="ink.muted">
          {item.flow.asked}
        </Text>
      )}
      {lastWords && (
        <Text fontSize="12.5px" color="ink" noOfLines={3}>
          {lastWords}
        </Text>
      )}
    </ChatStep>
  )
})
