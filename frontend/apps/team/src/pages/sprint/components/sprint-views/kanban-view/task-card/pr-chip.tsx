import { CheckCircle2, GitMerge, MessageSquare } from 'lucide-react'
import { PullRequestStatusEnum, type Task } from '@blacksmith/api'
import { isDoneWithUnmergedPr } from '@/shared/utils'
import { CardChip } from './card-chip'

interface PrChipProps {
  task: Task
}

/**
 * Where the task's pull request has got to, in two words.
 *
 * Three states, in order of what they ask of the reader:
 *
 *   - **Unmerged** — the ticket is done and the PR is still open. The
 *     only one of the three that is a request. It replaces the plain
 *     PR marker rather than sitting beside it: the marker already says
 *     "there is a PR here", and two chips saying that would be one
 *     chip and a decoration.
 *   - **Merged** — it shipped. Green, and terminal.
 *   - **PR** — a pull request exists and has not reached either of the
 *     above. The quiet default.
 *
 * `null` on all three counts renders nothing, which is most tickets
 * for most of their life.
 */
export function PrChip({ task }: PrChipProps) {
  if (isDoneWithUnmergedPr(task)) {
    return (
      <CardChip
        icon={GitMerge}
        tone="warning"
        label="Unmerged"
        tooltip="Done, but this pull request has not been merged. Merge it from the ticket to ship the change."
        isActionable
      />
    )
  }

  if (task.pull_request_status === PullRequestStatusEnum.MERGED) {
    return <CardChip icon={CheckCircle2} tone="success" label="Merged" isActionable />
  }

  if (!task.github_pr_url) return null

  return <CardChip icon={MessageSquare} tone="ink.faint" label="PR" />
}
