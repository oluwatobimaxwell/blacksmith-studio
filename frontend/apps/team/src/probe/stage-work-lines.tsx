import { VStack } from '@chakra-ui/react'
import type { FlowTicketMove } from '@blacksmith/api'
import { FlowMoveCard } from '@/features/studio/conversation/components/flow-move'
import { StageBoxContext } from '@/features/studio/conversation/components/stage-box-context'
import { SubAgentCard } from '@/features/studio/conversation/components/sub-agent'
import type { SubAgentItem } from '@/features/studio/conversation/utils/timeline-types'

const MOVE = {
  id: 'probe-move',
  task_id: 'probe-ticket',
  task_code: 'BACKLOG-010',
  from_status: 'review',
  to_status: 'test',
  at: '2027-01-01T07:13:00Z',
  by_name: '',
  stopped: '',
  runs: [{ id: 'probe-run', action: 'RunTestAgent', summary: 'Asked the tester', status: 'running', chat_id: 'c1' }],
} as unknown as FlowTicketMove

/** The chat's lines for a stage the box over the composer stands for: its move and its agent's part, as the chat draws
 *  them beside the box. */
export function StageWorkLines({ item }: { item: SubAgentItem }) {
  return (
    <StageBoxContext.Provider value={{ itemId: item.id, moveId: MOVE.id }}>
      <VStack w="full" align="stretch" spacing="xs">
        <FlowMoveCard move={MOVE} />
        <SubAgentCard item={item} isSelected={false} onSelect={() => undefined} />
      </VStack>
    </StageBoxContext.Provider>
  )
}
