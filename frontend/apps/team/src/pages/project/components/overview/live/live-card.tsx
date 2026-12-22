import { VStack } from '@chakra-ui/react'
import { Flex, LiveDot, Skeleton, Text } from '@blacksmith/ui-kit'
import type { LiveRailItem, SinceItem } from '../../../utils'
import { LiveRow } from './live-row'
import { LiveSince } from './live-since'

interface Props {
  items: LiveRailItem[]
  isLoading: boolean
  since: { items: SinceItem[]; seenAt: string | null; markSeen: () => void }
}

/** The project as it moves, in the facts column: what changed since the reader looked, then the newest few of the
 *  sprint's moves and the environments' deploys, newest first, on one thread. */
export function LiveCard({ items, isLoading, since }: Props) {
  const isQuiet = !isLoading && items.length === 0 && !since.items.length
  return (
    <VStack as="section" aria-label="Live" align="stretch" spacing="sm">
      <Flex align="center" gap="sm">
        <Text as="span" fontSize="13px" fontWeight={500} color="ink.muted">
          Live
        </Text>
        <LiveDot intent="working" size="sm" />
      </Flex>
      {since.seenAt && since.items.length > 0 && (
        <LiveSince items={since.items} seenAt={since.seenAt} onMarkSeen={since.markSeen} />
      )}
      {isQuiet ? (
        <Text fontSize="13px" color="ink.faint">
          Quiet for now. Moves and deploys show up here as they happen.
        </Text>
      ) : isLoading ? (
        <Skeleton h="120px" borderRadius="md" />
      ) : (
        <VStack as="ul" align="stretch" spacing={0} listStyleType="none">
          {items.map((item, index) => (
            <LiveRow key={item.key} item={item} isLast={index === items.length - 1} />
          ))}
        </VStack>
      )}
    </VStack>
  )
}
