import { Flex } from '@chakra-ui/react'
import { Avatar, Button, Text } from '@blacksmith/ui-kit'
import { useRequestReview } from '../hooks/use-request-review'

interface Props {
  sessionId: string
}

/** On a chat's open pull request with no review running: the reviewer asked from here, every ticket on it going into
 *  review with it. */
export function RequestReviewRow({ sessionId }: Props) {
  const review = useRequestReview(sessionId)
  return (
    <Flex align="center" gap="sm">
      <Avatar name={review.name} src={review.avatarUrl} size="xs" />
      <Text fontSize="12.5px" color="ink.muted" flex={1} minW={0} noOfLines={1}>
        Not reviewed yet
      </Text>
      <Button size="xs" variant="secondary" onClick={review.request} isLoading={review.isPending}>
        Request review
      </Button>
    </Flex>
  )
}
