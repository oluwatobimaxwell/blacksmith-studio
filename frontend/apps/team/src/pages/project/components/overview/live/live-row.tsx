import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import type { LiveRailItem } from '../../../utils'

/** One line of the rail: a dot in the colour of what happened, who and what, and how long ago at the end. */
export function LiveRow({ item }: { item: LiveRailItem }) {
  return (
    <Flex as="li" align="center" gap="sm" py="6px" minW={0}>
      <LiveDot intent={item.tone} size="sm" pulse={item.tone === 'working'} />
      <Text fontSize="13px" color="ink.subtle" noOfLines={1} flex={1} minW={0}>
        {item.actor && (
          <Text as="span" fontWeight={500} color="ink">
            {item.actor}{' '}
          </Text>
        )}
        {item.text}
      </Text>
      <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
        {formatRelativeTime(item.at)}
      </Text>
    </Flex>
  )
}
