import type { AgentProposal, TaskMessage, TaskRun } from '@blacksmith/api'
import { foldTimeline } from './fold-timeline'
import { timelineAtoms } from './timeline-atoms'
import type { TimelineItem } from './timeline-types'
import { withLatestTestCases } from './with-latest-test-cases'
import { withLiveTyping } from './with-live-typing'

export interface TimelineInput {
  runs: readonly TaskRun[]
  messages: readonly TaskMessage[]
  typing: Record<string, string>
  /** The changes the agent proposed, drawn where it proposed them. */
  proposals?: readonly AgentProposal[]
}

/** The ticket's chat, oldest first, without what is being typed: the part
 *  that changes with every step or message. */
export function buildSettledTimeline(input: Omit<TimelineInput, 'typing'>): TimelineItem[] {
  return withLatestTestCases(foldTimeline(timelineAtoms(input)))
}

/** The ticket's chat, oldest first. */
export function buildTimeline(input: TimelineInput): readonly TimelineItem[] {
  return withLiveTyping(buildSettledTimeline(input), input.runs, input.typing)
}
