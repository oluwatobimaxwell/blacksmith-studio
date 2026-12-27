import { Status567Enum, type ProjectSession, type SessionTicket } from '@blacksmith/api'
import { DesignReviewStrip } from '@/features/studio/design/components/design-review/design-review-strip'
import { PrNotOpened } from '@/features/studio/run/components/pr-not-opened'
import { PrStatusBlock } from '@/features/studio/run/components/pr-status-block'
import { TicketPrRow } from '@/features/studio/run/components/ticket-pr-row'
import type { PrStatusState } from '@/features/studio/run/hooks/use-pr-status'
import { CodeReviewStrip } from '@/features/studio/review/components/code-review-strip'
import { RequestReviewRow } from '@/features/studio/review/components/request-review-row'
import { ReviewingLine } from '@/features/studio/review/components/reviewing-line'
import type { StudioBranch } from '@/features/studio/utils/studio-branch'

interface Props {
  session: ProjectSession
  projectId: string
  work: StudioBranch
  pr: PrStatusState
  /** Tickets whose own pull request is opened from the chat's branch. */
  tickets: readonly SessionTicket[]
  hasChanges: boolean
}

/** The chat's branch's pull request: its own, as GitHub has it, with its reviews; else its tickets' own from it; else,
 *  once it has changes, opening one. Nothing before then. */
export function ChatPullRequest({ session, projectId, work, pr, tickets, hasChanges }: Props) {
  const reviews = (
    <>
      <CodeReviewStrip target={work.target} />
      <DesignReviewStrip target={work.target} />
    </>
  )
  if (pr.status)
    return (
      <PrStatusBlock
        status={pr.status}
        pr={pr}
        prUrl={session.github_pr_url || null}
        review={
          <>
            <ReviewingLine
              projectId={projectId}
              work={work}
              idle={pr.status.status === Status567Enum.OPEN && <RequestReviewRow sessionId={session.id} />}
            />
            {reviews}
          </>
        }
      />
    )
  if (tickets.length > 0)
    return (
      <>
        {tickets.map((ticket) => (
          <TicketPrRow key={ticket.id} ticket={ticket} pr={pr} />
        ))}
      </>
    )
  if (!hasChanges) return null
  return (
    <>
      <PrNotOpened />
      {reviews}
    </>
  )
}
