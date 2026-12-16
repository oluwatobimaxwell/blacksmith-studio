import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import type { LiveRailItem } from '../../../utils'

/** One line of the rail, on its thread: a dot in the colour of what happened, who and what, and how long ago. */
export function LiveRow({ item, isLast }: { item: LiveRailItem; isLast: boolean }) {
  return (
    <Flex as="li" gap="sm" position="relative" pb={isLast ? 0 : 'md'}>
      <Flex direction="column" align="center" pt="6px" flexShrink={0} w="10px">
        <LiveDot intent={item.tone} size="sm" pulse={item.tone === 'working'} />
        {!isLast && <Box position="absolute" top="18px" bottom="2px" left="4.5px" w="1px" bg="border" aria-hidden />}
      </Flex>
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Text fontSize="13px" lineHeight="1.45" color="ink.subtle" noOfLines={2}>
          {item.actor && (
            <Text as="span" fontWeight={600} color="ink">
              {item.actor}{' '}
            </Text>
          )}
          {item.text}
        </Text>
        <Text as="span" fontSize="11.5px" color="ink.faint">
          {formatRelativeTime(item.at)}
        </Text>
      </Flex>
    </Flex>
  )
}
