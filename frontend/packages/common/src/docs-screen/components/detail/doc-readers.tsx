import { VStack } from '@chakra-ui/react'
import { Avatar, Flex, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { formatRelativeTime } from '../../utils'

/** Who has read the doc since it last changed, most recent first, each with when. */
export function DocReaders({ doc }: { doc: ProjectDocument }) {
  const readers = doc.read_by ?? []
  if (readers.length === 0) {
    return (
      <Text fontSize="13px" color="ink.faint">
        Nobody has read it since it last changed.
      </Text>
    )
  }
  return (
    <VStack as="ul" align="stretch" spacing="xs" listStyleType="none">
      {readers.map((entry) => (
        <Flex as="li" key={entry.user.id} align="center" gap="sm" py="2px">
          <Avatar size="xs" name={entry.user.name} src={entry.user.avatar_url || undefined} />
          <Text as="span" fontSize="13px" color="ink" flex={1} minW={0} noOfLines={1}>
            {entry.user.name}
          </Text>
          <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
            {formatRelativeTime(entry.last_read_at)}
          </Text>
        </Flex>
      ))}
    </VStack>
  )
}
