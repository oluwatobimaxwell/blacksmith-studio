import type { ReactNode } from 'react'
import type { Task } from '@blacksmith/api'
import type { StudioBranch } from '../../utils/studio-branch'
import type { StudioPage } from '../utils/studio-pages'
import { CodeView } from '../../code/components/code-view'
import { ReadingColumn } from './layout/reading-column'
import { PreviewView } from '../../design/components/preview/preview-view'
import { ChangesView } from '../../review/components/changes/changes-view'
import { ReviewsView } from '../../review/components/reviews-view'
import { ReviewerView } from '../../review/components/reviewer-view'
import { DesignView } from '../../design/components/view/design-view'
import { TestCasesView } from '../../qa/components/tests/test-cases-view'
import { TicketsView } from '../../tickets/components/tickets-view'
import type { TicketRef } from '../../composer/utils/ticket-ref'
import type { ThreatRef } from '@/features/security/utils'
import { SecurityView } from '../../security/components/security-view'
import type { LogHandoff } from '@blacksmith/common/log-snippet'
import { ArtifactsView } from '../../artifacts/components/artifacts-view'
import { InfrastructuresView } from '../../infrastructures/components/infrastructures-view'
import { ProjectCodeView } from '../../code/components/project-code-view'
import { subjectId, type StudioSubject } from '../utils/studio-subject'

interface Props {
  page: StudioPage
  /** Whose studio: a ticket's, a code chat's or a plain chat's. */
  subject: StudioSubject
  /** Its branch; none for a plain chat, which has none and changes nothing. */
  work: StudioBranch | null
  /** The ticket, for its code review on Changes; none in a chat with no ticket. */
  task?: Task | null
  /** Puts a ticket in the composer, from a chat's Tickets tab; none where the chat takes none. */
  onPickTicket?: ((ticket: TicketRef) => void) | null
  /** Puts a threat in the composer, from a chat's Security tab. */
  onPickThreat?: (threat: ThreatRef) => void
  /** Where log lines picked in a chat's Infrastructures tab go: the composer, or the chat now. */
  logHandoff?: LogHandoff | null
  /** The chat this one started from, for its own tab; none when it started on its own. */
  origin?: ReactNode
}

/** The page of the tab open beside the chat: a chat's tickets, artifacts, threats and environments, the code (read-only
 *  on the default branch for a chat with no branch), the change, the test cases, the preview, the reviews of the code and
 *  the design, the chat it started from, or going live. */
export function StudioMain({
  page,
  subject,
  work,
  task = null,
  onPickTicket = null,
  onPickThreat,
  logHandoff = null,
  origin = null,
}: Props) {
  if (page === 'origin') return origin
  if (subject.kind !== 'task') {
    const { projectId } = subject
    if (page === 'tickets') return <TicketsView projectId={projectId} target={subject} onPick={onPickTicket} />
    if (page === 'artifacts') return <ArtifactsView projectId={projectId} target={subject} />
    if (page === 'security')
      return onPickThreat ? <SecurityView projectId={projectId} target={subject} onPick={onPickThreat} /> : null
    if (page === 'infrastructures')
      return <InfrastructuresView projectId={projectId} target={subject} logHandoff={logHandoff} />
    if (page === 'code' && !work) return <ProjectCodeView projectId={projectId} chatId={subjectId(subject)} />
  }
  if (!work) return null
  if (page === 'changes') return <ChangesView work={work} task={task} />
  if (page === 'tests') {
    return (
      <ReadingColumn>
        <TestCasesView />
      </ReadingColumn>
    )
  }
  if (page === 'design') return <DesignView work={work} />
  if (page === 'code') return <CodeView work={work} />
  if (page === 'review') return <ReviewsView work={work} />
  if (page === 'reviewer') return <ReviewerView work={work} />
  if (page === 'preview') return <PreviewView work={work} />
  return null
}
