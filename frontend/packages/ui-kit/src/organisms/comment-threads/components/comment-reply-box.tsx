import { Box } from '@chakra-ui/react'
import { useReplyBox } from '../hooks/use-reply-box'
import { CommentInput } from './comment-input'

/** A reply under a thread. */
export function CommentReplyBox({ onReply }: { onReply: (body: string) => void }) {
  const reply = useReplyBox(onReply)
  return (
    <Box
      mt="2px"
      pt="xs"
      borderTop="1px solid"
      borderColor="border.subtle"
      onClick={(event) => event.stopPropagation()}
    >
      <CommentInput
        value={reply.body}
        onChange={reply.setBody}
        onSend={reply.send}
        canSend={reply.canSend}
        label="Reply"
        placeholder="Reply"
        sendLabel="Send reply"
      />
    </Box>
  )
}
