import { Gauge } from 'lucide-react'
import { Center, SimpleGrid } from '@chakra-ui/react'
import pluralize from 'pluralize'
import type { TaskUsage } from '@blacksmith/api'
import { formatCompactNumber } from '@blacksmith/common'
import { Badge, Flex, ModalBody, ModalCloseButton, ModalHeader, Text } from '@blacksmith/ui-kit'
import { usagePart } from '../../utils/usage-part'
import { MetricTile } from '../../../components/tiles/metric-tile'
import { RunsUsageList } from './runs-usage-list'

interface Props {
  /** Null until anything is used. */
  usage: TaskUsage | null
  isLive: boolean
}

/** The session's usage: the total and its credits and the four kinds of token with their shares first, and each run's
 *  part folded under them. */
export function UsageDetail({ usage, isLive }: Props) {
  const total = usage?.total
  const all = total?.total_tokens ?? 0

  return (
    <>
      <ModalHeader pb="sm">
        <Flex align="center" gap="md" pr="xl">
          <Center boxSize="40px" borderRadius="lg" bg="surface.raised" color="ink.subtle" flexShrink={0}>
            <Gauge size={18} aria-hidden />
          </Center>
          <Flex direction="column" gap="2px" flex={1} minW={0}>
            <Flex align="center" gap="sm">
              <Text fontSize="15px" fontWeight={600}>
                Session usage
              </Text>
              {isLive && <Badge intent="primary">Counting</Badge>}
            </Flex>
            <Text variant="mono" fontSize="11.5px" color="ink.muted">
              {usage
                ? `${pluralize('run', usage.runs.length, true)} · ${all.toLocaleString('en')} tokens`
                : 'Nothing used yet'}
            </Text>
          </Flex>
        </Flex>
      </ModalHeader>
      <ModalCloseButton />
      <ModalBody pb="lg">
        {!usage || !total ? (
          <Flex p="md" borderRadius="lg" bg="surface.raised">
            <Text fontSize="12.5px" color="ink.muted">
              Tokens and credits show here once the agent starts working.
            </Text>
          </Flex>
        ) : (
          <Flex direction="column" gap="lg">
            <SimpleGrid columns={2} spacing="sm">
              <MetricTile label="Tokens" value={formatCompactNumber(all)} detail="in total" />
              <MetricTile label="Credits" value={total.credits.toLocaleString('en')} detail="charged" />
            </SimpleGrid>
            <SimpleGrid columns={2} spacing="sm">
              <MetricTile label="Input" {...usagePart(total.input_tokens, all)} />
              <MetricTile label="Cache read" {...usagePart(total.cached_input_tokens, all)} />
              <MetricTile label="Cache write" {...usagePart(total.cache_creation_input_tokens, all)} />
              <MetricTile label="Output" {...usagePart(total.output_tokens, all)} />
            </SimpleGrid>
            <RunsUsageList runs={usage.runs} totalTokens={all} />
            <Text fontSize="11.5px" color="ink.faint">
              As the model provider counted each call. Cache reads are tokens sent again from earlier in the session,
              billed at a lower rate.
            </Text>
          </Flex>
        )}
      </ModalBody>
    </>
  )
}
