import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import { Avatar } from '../../../atoms/avatar'
import { Text } from '../../../atoms/text'
import type { CommentAuthorView } from '../types'

/** Who wrote it and when, with room on the right for the card's own buttons. */
export function CommentAuthorLine({ author, end }: { author: CommentAuthorView; end?: ReactNode }) {
  return (
    <HStack spacing="xs" align="center" minH="20px">
      <Avatar size="2xs" name={author.name} src={author.avatarUrl || undefined} />
      <HStack spacing="6px" flex={1} minW={0} align="baseline">
        <Text as="span" fontSize="12.5px" fontWeight={600} noOfLines={1}>
          {author.name}
        </Text>
        <Text as="span" variant="muted" fontSize="11.5px" flexShrink={0}>
          {author.when}
        </Text>
      </HStack>
      {end}
    </HStack>
  )
}
