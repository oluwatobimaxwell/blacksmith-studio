import type { ReactNode } from 'react'
import type { Task } from '@blacksmith/api'
import type { LogHandoff } from '@blacksmith/common/log-snippet'
import type { ThreatRef } from '@/features/security/utils'
import type { StudioBranch } from '../../utils/studio-branch'
import type { TicketRef } from '../../composer/utils/ticket-ref'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import { ReadingColumn } from '../../screen/components/layout/reading-column'
import {
  ArtifactsView,
  ChangesView,
  CodeView,
  DesignView,
  InfrastructuresView,
  PreviewView,
  ProjectCodeView,
  ReviewerView,
  ReviewsView,
  SecurityView,
  TestCasesView,
  TicketsView,
} from './built-in-views'
import type { BuiltInPage } from '../types'

/** What a tab's body is given: where it is open, and what it can hand to the chat. */
export interface StudioTabContext {
  /** Whose studio: a ticket's, a code chat's or a plain chat's. */
  subject: StudioSubject
  /** Its branch; none for a plain chat, which has none and changes nothing. */
  work: StudioBranch | null
  /** The ticket, for its code review on Changes; none in a chat with no ticket. */
  task?: Task | null
  /** Puts a ticket in the composer, from a chat's Tickets tab; none where the chat takes none. */
  onPickTicket: ((ticket: TicketRef) => void) | null
  /** Puts a threat in the composer, from a chat's Security tab. */
  onPickThreat?: (threat: ThreatRef) => void
  /** Where log lines picked in a chat's Infrastructures tab go: the composer, or the chat now. */
  logHandoff: LogHandoff | null
}

/** Each built-in tab's body, drawn by Studio's own code: a chat's tickets, artifacts, threats and environments, the code
 *  (read-only on the default branch for a chat with no branch), the change, the test cases, the preview, the reviews
 *  of the code and the design, or going live, each loaded when it is first shown. `StudioMain` draws a tab only in the kinds of studio its app shows in, so
 *  the checks here only narrow the types. */
export const BUILT_IN_SCREENS: Record<BuiltInPage, (context: StudioTabContext) => ReactNode> = {
  tickets: ({ subject, onPickTicket }) =>
    subject.kind !== 'task' && <TicketsView projectId={subject.projectId} target={subject} onPick={onPickTicket} />,
  artifacts: ({ subject }) =>
    subject.kind !== 'task' && <ArtifactsView projectId={subject.projectId} target={subject} />,
  security: ({ subject, onPickThreat }) =>
    subject.kind !== 'task' &&
    onPickThreat && <SecurityView projectId={subject.projectId} target={subject} onPick={onPickThreat} />,
  infrastructures: ({ subject, logHandoff }) =>
    subject.kind !== 'task' && (
      <InfrastructuresView projectId={subject.projectId} target={subject} logHandoff={logHandoff} />
    ),
  code: ({ subject, work }) => {
    if (work) return <CodeView work={work} />
    return subject.kind !== 'task' && <ProjectCodeView projectId={subject.projectId} chatId={subjectId(subject)} />
  },
  changes: ({ work, task = null }) => work && <ChangesView work={work} task={task} />,
  tests: ({ work }) =>
    work && (
      <ReadingColumn>
        <TestCasesView />
      </ReadingColumn>
    ),
  design: ({ work }) => work && <DesignView work={work} />,
  review: ({ work }) => work && <ReviewsView work={work} />,
  reviewer: ({ work }) => work && <ReviewerView work={work} />,
  preview: ({ work }) => work && <PreviewView work={work} />,
}
