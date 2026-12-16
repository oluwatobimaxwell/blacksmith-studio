import { ExternalLink, GitPullRequest } from 'lucide-react'
import { ChatCard, ChatCardAction } from '@blacksmith/ui-kit'
import type { TaskRun } from '@blacksmith/api'
import { timeOfDay } from '../../utils/time-of-day'

interface Props {
  run: TaskRun
  teammateName: string
  prUrl: string | null
}

/** The hand-over from writing to review: the pull request, opened or pushed to, and the way to it on GitHub. */
export function PullRequestSummary({ run, teammateName, prUrl }: Props) {
  const said = (run.message || `Opened pull request #${run.pr_number ?? ''}`).replace(/\.$/, '')
  const title = `${teammateName} ${said.charAt(0).toLowerCase()}${said.slice(1)}`

  return (
    <ChatCard
      icon={GitPullRequest}
      title={title}
      description={`Handed to review · ${timeOfDay(run.ended_at)}`}
      footer={
        prUrl && (
          <ChatCardAction
            as="a"
            href={prUrl}
            target="_blank"
            rel="noreferrer"
            rightIcon={<ExternalLink size={11} aria-hidden />}
          >
            Open in GitHub
          </ChatCardAction>
        )
      }
    />
  )
}
