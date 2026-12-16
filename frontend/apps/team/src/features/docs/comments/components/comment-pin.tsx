import { Box, Center } from '@chakra-ui/react'
import { MessageSquare } from 'lucide-react'
import { Avatar, Text } from '@blacksmith/ui-kit'
import type { CommentAuthorView } from '@blacksmith/ui-kit'

interface CommentPinProps {
  left: number
  top: number
  author?: CommentAuthorView
  count?: number
  isActive?: boolean
  label: string
  onClick?: () => void
}

/** A comment's pin over an artifact: a bubble with its first writer's face and, past one, how many comments it holds,
 *  pointing down at the spot it is about. */
export function CommentPin({ left, top, author, count = 0, isActive, label, onClick }: CommentPinProps) {
  return (
    <Box
      as="button"
      type="button"
      aria-label={label}
      aria-pressed={isActive}
      onClick={onClick}
      position="absolute"
      left={`${left}px`}
      top={`${top}px`}
      transform="translate(0, -100%)"
      display="flex"
      alignItems="center"
      gap="2xs"
      p="2px"
      pr={count > 1 ? 'xs' : '2px'}
      bg="surface.paper"
      border="1.5px solid"
      borderColor={isActive ? 'accent.solid' : 'border'}
      borderRadius="full"
      borderBottomLeftRadius="0"
      boxShadow={isActive ? 'lg' : 'md'}
      pointerEvents="auto"
      cursor="pointer"
      transition="transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease"
      _hover={{ transform: 'translate(0, -100%) scale(1.06)', boxShadow: 'lg' }}
      sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
    >
      {author ? (
        <Avatar size="xs" name={author.name} src={author.avatarUrl} w="22px" h="22px" />
      ) : (
        <Center w="22px" h="22px" borderRadius="full" bg="accent.subtle" color="accent.text">
          <MessageSquare size={12} aria-hidden />
        </Center>
      )}
      {count > 1 && (
        <Text as="span" fontSize="11px" fontWeight={600} color="ink.muted" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {count}
        </Text>
      )}
    </Box>
  )
}
