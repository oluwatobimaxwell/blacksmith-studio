import type { Task } from '@blacksmith/api'
import { Flex, RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '@blacksmith/common/folding-group'
import { usePullRequestFilter } from '../../hooks'
import type { OpenPullRequest } from '../../utils'
import { PullRequestRow } from './pull-request-row'
import { ReviewPipeline } from './review-pipeline'

interface Props {
  pullRequests: OpenPullRequest[]
  taskHref: (task: Task) => string
  previewHref: (task: Task) => string
}

/** The running sprint's open pull requests: how they stand and their road from draft to ready to merge as a filter,
 *  over a row each, narrowed to one step when one is picked. */
export function PullRequestSection({ pullRequests, taskHref, previewHref }: Props) {
  const filter = usePullRequestFilter(pullRequests)
  return (
    <Flex direction="column" gap="xl">
      <ReviewPipeline
        pullRequests={pullRequests}
        options={filter.options}
        selected={filter.selected}
        onSelect={filter.pick}
      />
      <FoldingGroup label="Open pull requests" count={filter.shown.length || undefined} isOnPage>
        {filter.shown.length === 0 ? (
          <FoldingGroupEmpty>No pull request is open on this sprint.</FoldingGroupEmpty>
        ) : (
          <RecordList
            items={filter.shown}
            getItemKey={(pr) => pr.task.id}
            renderItem={(pr) => <PullRequestRow pr={pr} href={taskHref(pr.task)} previewHref={previewHref(pr.task)} />}
            isOnPage
          />
        )}
      </FoldingGroup>
    </Flex>
  )
}
