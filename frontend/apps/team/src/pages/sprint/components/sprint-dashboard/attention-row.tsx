import { PlaceLink } from '@blacksmith/common/place'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { AttentionItem } from '@/shared/utils'

/** One task that needs someone: its code and title, a link into it, and why. */
export function AttentionRow({ item, sprintId }: { item: AttentionItem; sprintId: string }) {
  const p = useBuildPath()
  return (
    <Flex
      as={PlaceLink}
      to={p.build(Path.TaskDetail, { sprintId, taskId: item.task.id })}
      align="center"
      gap="sm"
      py="xs"
      px="xs"
      mx="-xs"
      borderRadius="sm"
      minW={0}
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Box w="7px" h="7px" borderRadius="full" bg={item.tone} flexShrink={0} />
      <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.faint" flexShrink={0}>
        {item.task.code}
      </Text>
      <Text as="span" fontSize="13px" color="ink" noOfLines={1} flex={1} minW={0}>
        {item.task.title}
      </Text>
      <Text as="span" fontSize="12px" color={item.tone} flexShrink={0} whiteSpace="nowrap">
        {item.reason}
      </Text>
    </Flex>
  )
}
