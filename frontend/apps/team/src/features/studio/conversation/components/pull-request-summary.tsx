import { ExternalLink, GitPullRequest } from 'lucide-react'
import { ChatStep, ChatStepAction } from '@blacksmith/ui-kit'
import type { TaskRun } from '@blacksmith/api'
import { timeOfDay } from '../../utils/time-of-day'

interface Props {
  run: TaskRun
  prUrl: string | null
}

/** The hand-over from writing to review, as a line: the pull request, opened or pushed to, and the way to it on
 *  GitHub. */
export function PullRequestSummary({ run, prUrl }: Props) {
  const said = (run.message || `Opened pull request #${run.pr_number ?? ''}`).replace(/\.$/, '')
  return (
    <ChatStep
      icon={GitPullRequest}
      title={said}
      detail={`handed to review · ${timeOfDay(run.ended_at)}`}
      actions={
        prUrl && (
          <ChatStepAction
            as="a"
            href={prUrl}
            target="_blank"
            rel="noreferrer"
            rightIcon={<ExternalLink size={11} aria-hidden />}
          >
            GitHub
          </ChatStepAction>
        )
      }
    />
  )
}
