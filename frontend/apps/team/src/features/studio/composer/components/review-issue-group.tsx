import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ReviewIssueRow as Row } from '../hooks/use-review-issues'
import { ReviewIssueRow } from './review-issue-row'

/** The notes of one review under its name; nothing while it has none. */
export function ReviewIssueGroup({ label, issues }: { label: string; issues: readonly Row[] }) {
  if (!issues.length) return null
  return (
    <Box>
      <Text variant="eyebrow" color="ink.faint" px="sm" pt="sm" pb="2px">
        {label}
      </Text>
      {issues.map((issue) => (
        <ReviewIssueRow key={issue.id} issue={issue} />
      ))}
    </Box>
  )
}
