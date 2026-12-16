import { GitPullRequest } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { DashboardCard } from '@/shared/components/dashboard-card'
import { usePullRequestFilter } from '../../hooks'
import type { OpenPullRequest } from '../../utils'
import { PullRequestTable } from './pull-request-table'
import { ReviewPipeline } from './review-pipeline'

interface Props {
  pullRequests: OpenPullRequest[]
  taskHref: (task: Task) => string
  previewHref: (task: Task) => string
  codebaseHref: string
}

/** The running sprint's open pull requests: the review pipeline, from draft to ready to merge, over a table of them,
 *  narrowed to one step when one is picked. */
export function PullRequestSection({ pullRequests, taskHref, previewHref, codebaseHref }: Props) {
  const filter = usePullRequestFilter(pullRequests)
  return (
    <Flex direction="column" gap="lg">
      <ReviewPipeline
        pullRequests={pullRequests}
        selected={filter.selected}
        onSelect={filter.toggle}
        codebaseHref={codebaseHref}
      />
      {pullRequests.length === 0 ? (
        <DashboardCard
          title="Open pull requests"
          icon={<GitPullRequest size={13} strokeWidth={1.75} />}
          empty="No pull request is open on this sprint."
        />
      ) : (
        <PullRequestTable pullRequests={filter.shown} taskHref={taskHref} previewHref={previewHref} />
      )}
    </Flex>
  )
}
