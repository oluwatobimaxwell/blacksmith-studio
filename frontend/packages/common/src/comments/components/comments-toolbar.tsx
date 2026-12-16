import { ArrowDownUp } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { CommentsOrdering } from '../hooks'

interface CommentsToolbarProps {
  order: CommentsOrdering
  onToggleOrder: () => void
}

const ORDER_LABEL: Record<CommentsOrdering, string> = {
  '-created_at': 'Most recent',
  created_at: 'Oldest first',
}

const NEXT_LABEL: Record<CommentsOrdering, string> = {
  '-created_at': 'Switch to oldest first',
  created_at: 'Switch to most recent',
}

/**
 * The one control the thread needs: which end to read from.
 *
 * This used to be a full header — "Comments" and a count badge — sitting
 * directly beneath a tab that already said "Comments" and already
 * carried the count. Two headings for one list, with the composer
 * wedged between them, so the reader met the word twice before meeting
 * a comment. The heading belongs to whoever mounts the thread.
 */
export function CommentsToolbar({ order, onToggleOrder }: CommentsToolbarProps) {
  return (
    <Flex justify="flex-end" pt="xs">
      <Flex
        as="button"
        type="button"
        align="center"
        gap="xs"
        color="ink.faint"
        bg="transparent"
        border="none"
        cursor="pointer"
        px="xs"
        py="xs"
        borderRadius="xs"
        aria-label={NEXT_LABEL[order]}
        onClick={onToggleOrder}
        _hover={{ color: 'ink' }}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      >
        <ArrowDownUp size={12} aria-hidden />
        <Text as="span" fontSize="12.5px" color="inherit">
          {ORDER_LABEL[order]}
        </Text>
      </Flex>
    </Flex>
  )
}
