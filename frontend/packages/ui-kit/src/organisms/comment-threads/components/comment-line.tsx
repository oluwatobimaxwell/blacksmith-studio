import { VStack } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import { CommentAuthorLine } from './comment-author-line'
import type { CommentView } from '../types'

export function CommentLine({ comment }: { comment: CommentView }) {
  return (
    <VStack align="stretch" spacing="2px">
      <CommentAuthorLine author={comment.author} />
      <Text fontSize="13.5px" whiteSpace="pre-wrap">
        {comment.body}
      </Text>
    </VStack>
  )
}
