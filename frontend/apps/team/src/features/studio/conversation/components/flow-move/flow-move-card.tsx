import { Flex } from '@chakra-ui/react'
import { Workflow } from 'lucide-react'
import type { FlowTicketMove } from '@blacksmith/api'
import { Surface, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@/shared/utils'
import { timeOfDay } from '../../../utils/time-of-day'
import { flowMoveByline } from '../../utils/flow-move-byline'
import { FlowMoveRunRow } from './flow-move-run-row'

/** A ticket of the chat moved to a stage: where to, who moved it and when, and what the stage did, each action as it
 *  stands. */
export function FlowMoveCard({ move }: { move: FlowTicketMove }) {
  return (
    <Surface as="section" aria-label={`Moved to ${TASK_STATUS_META[move.to_status].label}`} tone="subtle" size="sm">
      <Flex direction="column" gap="sm">
        <Flex align="center" gap="sm" color="ink.muted" minW={0}>
          <Workflow size={14} aria-hidden />
          <Text fontSize="13px" fontWeight={600} color="ink">
            {move.task_code} moved to {TASK_STATUS_META[move.to_status].label}
          </Text>
          <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
            {flowMoveByline(move.by_name, timeOfDay(move.at))}
          </Text>
        </Flex>
        {move.runs.map((run) => (
          <FlowMoveRunRow key={run.id} run={run} />
        ))}
      </Flex>
    </Surface>
  )
}
