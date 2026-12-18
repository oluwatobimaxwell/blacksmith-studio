import { Box } from '@chakra-ui/react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { ReviewIssues } from '../hooks/use-review-issues'
import { PickerFoot } from './picker-foot'
import { ReviewIssueGroup } from './review-issue-group'

interface Props {
  issues: ReviewIssues
  onClose: () => void
}

/** The review's notes not yet resolved, in the `+` menu, on the code and the design: each added to the next message
 *  with a click, or all at once. */
export function ReviewIssuesPanel({ issues, onClose }: Props) {
  return (
    <>
      <Flex
        align="center"
        justify="space-between"
        gap="sm"
        px="md"
        py="sm"
        borderBottom="1px solid"
        borderColor="border.subtle"
      >
        <Text fontSize="13px" fontWeight={600} color="ink">
          Not resolved yet
        </Text>
        {issues.addAll && (
          <Button size="xs" variant="soft" onClick={issues.addAll}>
            Add all
          </Button>
        )}
      </Flex>
      <Box maxH="320px" overflowY="auto" p="xs">
        <ReviewIssueGroup label="Code" issues={issues.code} />
        <ReviewIssueGroup label="Design" issues={issues.design} />
      </Box>
      {issues.openReviews && <PickerFoot label="All reviews" onOpen={issues.openReviews} onClose={onClose} />}
    </>
  )
}
