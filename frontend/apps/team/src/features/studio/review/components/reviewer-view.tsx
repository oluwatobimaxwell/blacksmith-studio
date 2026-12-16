import { ScanSearch } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { EmptyState, Text, WorkingAvatar } from '@blacksmith/ui-kit'
import { CancelReviewButton, LiveReviewActivity } from '@blacksmith/common/review-drawer'
import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import type { StudioBranch } from '../../utils/studio-branch'
import { useReviewerView } from '../hooks/use-reviewer-view'

/** The code review tab: the reviewer reading the pull request, step by step as they go, and stopping them; once no
 *  review runs, where to find what they said. */
export function ReviewerView({ work }: { work: StudioBranch }) {
  const { projectId, review, reviewer } = useReviewerView(work)
  if (!review) {
    return (
      <EmptyState
        flex={1}
        justify="center"
        icon={<ScanSearch size={20} aria-hidden />}
        title={`${reviewer.name} is not reviewing right now`}
        description="A review shows here while it reads the pull request. What it said is in the Reviews tab and on the pull request."
      />
    )
  }
  return (
    <Flex direction="column" gap="lg" flex={1} minH={0} px="lg" py="md">
      <Flex align="center" gap="sm">
        <WorkingAvatar
          name={reviewer.name}
          src={agentMarkSrc(reviewer.avatarUrl, review.state === 'reviewing')}
          size="sm"
          isWorking={review.state === 'reviewing'}
        />
        <Text fontSize="14px" fontWeight={600} color="ink" flex={1} minW={0} noOfLines={1}>
          {reviewer.name} on pull request #{review.prNumber}
        </Text>
        <CancelReviewButton projectId={projectId} prNumber={review.prNumber} state={review.state} />
      </Flex>
      <LiveReviewActivity review={review} projectId={projectId} fill />
    </Flex>
  )
}
