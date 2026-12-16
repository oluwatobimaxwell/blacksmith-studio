import { Box } from '@chakra-ui/react'
import { Composer } from '@blacksmith/ui-kit'
import { useLineComment } from '../../hooks/use-line-comment'
import type { LinePick } from '../../../composer/utils/code-references'
import type { CodeComments } from '../../hooks/use-code-comments'
import type { CodeReview } from '../../../review/hooks/use-code-review'
import { LineCommentChatActions } from './line-comment-chat-actions'
import { LineCommentHeader } from './line-comment-header'

interface Props {
  pick: LinePick
  review: CodeReview
  /** Talking to the teammate about the lines; null where the reader cannot chat. */
  chat: CodeComments | null
  onClose: () => void
}

/**
 * A comment on picked lines, opened under them as on a GitHub review: Enter keeps it on the review for anyone on the
 * ticket to read and pass on. Whoever chats with the teammate can instead send the lines to it now or add them to
 * the next message. Esc lets it go.
 */
export function LineCommentCard({ pick, review, chat, onClose }: Props) {
  const comment = useLineComment(pick, review, chat, onClose)
  return (
    <Box
      mx="sm"
      my="sm"
      maxW="720px"
      fontFamily="body"
      onKeyDown={comment.onKeyDown}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <Composer
        autoFocus
        value={comment.note}
        onChange={comment.setNote}
        onSend={({ text }) => comment.comment(text)}
        isSending={comment.isCommenting}
        placeholder="Leave a review comment on these lines"
        sendLabel="Comment"
        header={<LineCommentHeader pick={pick} onClose={onClose} />}
        leftTray={
          comment.toChat && (
            <LineCommentChatActions
              teammateName={comment.toChat.teammateName}
              onSend={comment.toChat.send}
              onAttach={comment.toChat.attach}
            />
          )
        }
        minRows={2}
        maxRows={10}
      />
    </Box>
  )
}
