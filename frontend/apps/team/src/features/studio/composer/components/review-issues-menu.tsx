import { MessageSquareWarning } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Flex, Text, useDisclosure } from '@blacksmith/ui-kit'
import { CountPill } from '@/shared/components/count-pill'
import type { ReviewIssues } from '../hooks/use-review-issues'
import { PickerFoot } from './picker-foot'
import { ReviewIssueGroup } from './review-issue-group'
import { TrayPicker } from './tray-picker'

/** A tool in the composer's tray while the review has notes not yet resolved, with how many: they open above it, on the
 *  code and the design, each added to the next message with a click, or all at once. */
export function ReviewIssuesMenu({ issues, isDisabled = false }: { issues: ReviewIssues; isDisabled?: boolean }) {
  const popover = useDisclosure()
  if (!issues.count) return null
  return (
    <TrayPicker
      label={`Review notes, ${issues.count} not resolved`}
      tooltip="Review notes"
      icon={<MessageSquareWarning size={15} aria-hidden />}
      badge={<CountPill count={issues.count} />}
      isOpen={popover.isOpen}
      onOpen={popover.onOpen}
      onClose={popover.onClose}
      isDisabled={isDisabled}
    >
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
      {issues.openReviews && <PickerFoot label="All reviews" onOpen={issues.openReviews} onClose={popover.onClose} />}
    </TrayPicker>
  )
}
