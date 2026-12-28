import { Box, Flex } from '@chakra-ui/react'
import type { FlowActionRun } from '@blacksmith/api'
import { Spinner, Text } from '@blacksmith/ui-kit'
import { LIFECYCLE_RUN_STATUS } from '@/shared/utils'
import { FLOW_RUN_MARK } from '../../utils/flow-run-mark'

/** One thing the stage did on the move: what, how it stands, and what it said. */
export function FlowMoveRunRow({ run }: { run: FlowActionRun }) {
  const { icon: Icon, color } = FLOW_RUN_MARK[run.status]
  return (
    <Flex align="flex-start" gap="sm" minW={0}>
      <Box
        as="span"
        role="img"
        aria-label={LIFECYCLE_RUN_STATUS[run.status].label}
        display="inline-flex"
        h="20px"
        alignItems="center"
        flexShrink={0}
        color={color}
      >
        {Icon ? <Icon size={13} strokeWidth={2.25} aria-hidden /> : <Spinner size="xs" thickness="1.5px" />}
      </Box>
      <Flex direction="column" minW={0}>
        <Text fontSize="13px" lineHeight="20px">
          {run.summary}
        </Text>
        {run.message && (
          <Text fontSize="12.5px" color="ink.muted">
            {run.message}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
