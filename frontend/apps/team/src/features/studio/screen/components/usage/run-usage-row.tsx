import { Box } from '@chakra-ui/react'
import type { RunUsage } from '@blacksmith/api'
import { formatCompactNumber, formatRelativeTime } from '@blacksmith/common'
import { runKindLabel } from '@blacksmith/common/task-runs'
import { Flex, Text } from '@blacksmith/ui-kit'
import { LIVE_RUN_STATES } from '../../../conversation/utils/live-run-states'
import { usageShare } from '../../utils/usage-share'
import { ShareMeter } from './share-meter'

interface Props {
  run: RunUsage
  /** Every run's tokens together, for this run's share. */
  totalTokens: number
}

/** One run in a single slim line: a dot (lit while it runs), what it was and when, its share of the session as a small
 *  meter, then its tokens and credits. */
export function RunUsageRow({ run, totalTokens }: Props) {
  const isLive = LIVE_RUN_STATES.includes(run.state)
  const share = usageShare(run.totals.total_tokens, totalTokens)
  return (
    <Flex align="center" gap="sm" h="34px" px="sm" borderRadius="md" _hover={{ bg: 'surface.raised' }}>
      <Box
        w="6px"
        h="6px"
        borderRadius="full"
        flexShrink={0}
        bg={isLive ? 'accent' : 'ink.faint'}
        opacity={isLive ? 1 : 0.5}
      />
      <Flex align="baseline" gap="sm" minW={0} flex={1}>
        <Text fontSize="13px" color="ink" noOfLines={1}>
          {runKindLabel(run.kind)}
        </Text>
        <Text fontSize="11px" color="ink.faint" flexShrink={0}>
          {isLive ? 'now' : formatRelativeTime(run.started_at)}
        </Text>
      </Flex>
      <ShareMeter percent={share} />
      <Text
        fontSize="12px"
        fontFamily="mono"
        color="ink"
        flexShrink={0}
        w="48px"
        textAlign="right"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {formatCompactNumber(run.totals.total_tokens)}
      </Text>
      <Text
        fontSize="11px"
        fontFamily="mono"
        color="ink.faint"
        flexShrink={0}
        w="56px"
        textAlign="right"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {run.totals.credits.toLocaleString('en')} cr
      </Text>
    </Flex>
  )
}
