import type { SegmentedControlOption } from '@blacksmith/ui-kit'
import type { OpenPullRequest } from './open-pull-requests'
import { pullRequestPipeline } from './pull-request-pipeline'

/** The ways the open pull requests narrow, as the filter offers them: every one, then each step of their road from
 *  draft to ready to merge with how many stand there; an empty step is offered but cannot be picked. */
export function pullRequestFilters(pullRequests: OpenPullRequest[]): SegmentedControlOption<string>[] {
  return [
    { value: '', label: `All ${pullRequests.length}` },
    ...pullRequestPipeline(pullRequests).map((step) => ({
      value: step.state,
      label: `${step.label} ${step.count}`,
      isDisabled: step.count === 0,
    })),
  ]
}
