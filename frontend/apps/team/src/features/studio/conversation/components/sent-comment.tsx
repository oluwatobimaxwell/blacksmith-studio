import { Box } from '@chakra-ui/react'
import { QuoteBlock, type ConversationQuote } from '@blacksmith/ui-kit'

/** A comment a message sent to the agent, above its words: the text it is about, quoted, folded when long. */
export function SentComment({ comment, isSending = false }: { comment: ConversationQuote; isSending?: boolean }) {
  return (
    <Box w="full" maxW="560px" opacity={isSending ? 0.7 : 1}>
      <QuoteBlock quote={comment} />
    </Box>
  )
}
