import { Box, HStack, VStack } from '@chakra-ui/react'
import { MessageSquare, X } from 'lucide-react'
import { IconButton } from '../../../atoms/icon-button'
import { Text } from '../../../atoms/text'
import { EmptyState } from '../../../molecules/empty-state'
import { commentsEmpty } from '../utils/comments-filters'
import { threadCounts, threadsIn } from '../utils/threads-in'
import { CommentThreadRow } from './comment-thread-row'
import { CommentsFilterMenu } from './comments-filter-menu'
import type { CommentThreadView, CommentsFilter } from '../types'

interface CommentsPanelProps {
  threads: CommentThreadView[]
  filter: CommentsFilter
  onFilter: (filter: CommentsFilter) => void
  activeId: string | null
  onSelect: (id: string) => void
  onResolve: (id: string, resolved: boolean) => void
  onReply: (id: string, body: string) => void
  onClose: () => void
  /** How to start a comment on this kind of artifact, said when there are none. */
  howToComment: string
}

/** Every comment on the artifact, open or resolved, as a list: each the words it is about, then what was said. */
export function CommentsPanel({
  threads,
  filter,
  onFilter,
  activeId,
  onSelect,
  onResolve,
  onReply,
  onClose,
  howToComment,
}: CommentsPanelProps) {
  const shown = threadsIn(threads, filter)
  const empty = commentsEmpty(filter, howToComment)
  return (
    <VStack
      as="aside"
      aria-label="Comments"
      align="stretch"
      spacing={0}
      h="100%"
      w="320px"
      flexShrink={0}
      borderLeft="1px solid"
      borderColor="border"
      bg="surface.canvas"
    >
      <HStack px="md" h="44px" spacing="xs" borderBottom="1px solid" borderColor="border.subtle">
        <Text as="span" fontWeight={600} fontSize="13.5px">
          Comments
        </Text>
        <Text as="span" fontSize="13px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {shown.length}
        </Text>
        <Box flex={1} />
        <CommentsFilterMenu filter={filter} counts={threadCounts(threads)} onFilter={onFilter} />
        <IconButton
          aria-label="Close comments"
          icon={<X size={15} aria-hidden />}
          size="xs"
          variant="ghost"
          color="ink.faint"
          _hover={{ color: 'ink' }}
          onClick={onClose}
        />
      </HStack>
      <Box overflowY="auto" flex={1}>
        {shown.length === 0 ? (
          <Box px="md" py="xl">
            <EmptyState
              icon={<MessageSquare size={24} strokeWidth={1.5} />}
              title={empty.title}
              description={empty.description}
            />
          </Box>
        ) : (
          shown.map((thread) => (
            <CommentThreadRow
              key={thread.id}
              thread={thread}
              isActive={thread.id === activeId}
              onSelect={() => onSelect(thread.id)}
              onResolve={(resolved) => onResolve(thread.id, resolved)}
              onReply={(body) => onReply(thread.id, body)}
            />
          ))
        )}
      </Box>
    </VStack>
  )
}
