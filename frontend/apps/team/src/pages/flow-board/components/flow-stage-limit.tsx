import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import type { FlowLimit } from '@blacksmith/api'
import { flowLimitReason } from '../utils'

interface FlowStageLimitProps {
  count: number
  limit: FlowLimit
  isFull: boolean
  /** Tickets waiting in the stage's queue to come in. */
  waiting?: number
}

/** A stage's count against its limit, "3 of 4", in the warning tone once full, then how many wait to come in; where
 *  the limit comes from on hover. */
export function FlowStageLimit({ count, limit, isFull, waiting = 0 }: FlowStageLimitProps) {
  return (
    <Tooltip label={flowLimitReason(limit)} placement="top" openDelay={150} hasArrow>
      <Flex align="center" px="xs" cursor="help" flexShrink={0} data-full={isFull || undefined}>
        <Text as="span" fontSize="12px" fontWeight={500} fontFamily="mono" color={isFull ? 'warning' : 'ink.faint'}>
          {count} of {limit.limit}
          {waiting > 0 && ` · ${waiting} waiting`}
        </Text>
      </Flex>
    </Tooltip>
  )
}
