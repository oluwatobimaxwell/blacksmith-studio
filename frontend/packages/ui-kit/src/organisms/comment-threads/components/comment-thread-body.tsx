import { VStack } from '@chakra-ui/react'
import { Check, CircleCheck, RotateCcw } from 'lucide-react'
import { IconButton } from '../../../atoms/icon-button'
import { Spinner } from '../../../atoms/spinner'
import { Tooltip } from '../../../atoms/tooltip'
import { CommentLine } from './comment-line'
import { CommentReplyBox } from './comment-reply-box'
import { CommentStatusLine } from './comment-status-line'
import { CommentSuggestion } from './comment-suggestion'
import { CommentThreadQuote } from './comment-thread-quote'
import type { CommentThreadView } from '../types'

interface CommentThreadBodyProps {
  thread: CommentThreadView
  isActive: boolean
  /** Opens with the words it is about, where they are not beside it. */
  hasQuote: boolean
  onResolve: (resolved: boolean) => void
  onReply: (body: string) => void
}

/** What a thread says, in a card or a row: resolving it (shown on pointing at it, or once chosen), its comments, where it stands, its suggested edits, and, while
 *  it is the one chosen, a reply. */
export function CommentThreadBody({ thread, isActive, hasQuote, onResolve, onReply }: CommentThreadBodyProps) {
  const label = thread.isResolved ? 'Reopen' : 'Resolve'
  return (
    <VStack align="stretch" spacing="sm" position="relative">
      <Tooltip label={label}>
        <IconButton
          aria-label={label}
          icon={thread.isResolved ? <RotateCcw size={13} aria-hidden /> : <Check size={14} aria-hidden />}
          size="xs"
          variant="ghost"
          color="ink.faint"
          _hover={{ color: 'ink' }}
          position="absolute"
          top="-3px"
          right="-8px"
          opacity={isActive ? 1 : 0}
          transition="opacity 120ms ease"
          _groupHover={{ opacity: 1 }}
          _focusVisible={{ opacity: 1 }}
          sx={{ '@media (hover: none)': { opacity: 1 } }}
          onClick={(event) => {
            event.stopPropagation()
            onResolve(!thread.isResolved)
          }}
        />
      </Tooltip>
      {hasQuote && <CommentThreadQuote quote={thread.quote} />}
      {thread.comments.map((comment) => (
        <CommentLine key={comment.id} comment={comment} />
      ))}
      {thread.working && <CommentStatusLine icon={<Spinner size="xs" />} label={thread.working} />}
      {thread.suggestions.map((suggestion) => (
        <CommentSuggestion key={suggestion.id} suggestion={suggestion} />
      ))}
      {thread.isResolved && <CommentStatusLine icon={<CircleCheck size={13} aria-hidden />} label="Resolved" />}
      {isActive && !thread.isResolved && <CommentReplyBox onReply={onReply} />}
    </VStack>
  )
}
