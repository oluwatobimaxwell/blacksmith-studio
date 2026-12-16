import { Box } from '@chakra-ui/react'
import { CommentThreadBody } from './comment-thread-body'
import type { CommentThreadView } from '../types'

interface CommentThreadRowProps {
  thread: CommentThreadView
  isActive: boolean
  onSelect: () => void
  onResolve: (resolved: boolean) => void
  onReply: (body: string) => void
}

/** A thread in the Comments panel's list: the words it is about, then what was said, the chosen one raised. */
export function CommentThreadRow({ thread, isActive, onSelect, onResolve, onReply }: CommentThreadRowProps) {
  return (
    <Box
      role="group"
      px="md"
      py="md"
      bg={isActive ? 'surface.raised' : undefined}
      borderBottom="1px solid"
      borderColor="border.subtle"
      cursor="pointer"
      transition="background-color 160ms ease"
      _hover={isActive ? undefined : { bg: 'surface.subtle' }}
      onClick={onSelect}
    >
      <CommentThreadBody thread={thread} isActive={isActive} hasQuote onResolve={onResolve} onReply={onReply} />
    </Box>
  )
}
