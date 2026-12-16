import type { Task } from '@blacksmith/api'
import type { FlowStep } from '../../run/utils/studio-flow'

/** Where a stage stands before the timeline places it: behind the work, the one it is on, held up, or still ahead. */
export type Standing = 'done' | 'here' | 'stuck' | 'ahead'

/** A stage as the timeline drafts it, before it knows which one the work is on. */
export type FlowDraft = Omit<FlowStep, 'state'> & { standing: Standing }

/** How a review's standing shows as a badge. */
export const REVIEW_INTENT: Record<Standing, 'success' | 'warning' | 'primary' | 'neutral'> = {
  done: 'success',
  stuck: 'warning',
  here: 'primary',
  ahead: 'neutral',
}

/**
 * The ticket's code review as a stage: approved, notes to act on, a pass that did not finish, the reviewer reading it,
 * or not asked for yet; what to do about it, and the quick actions that do it. None on a plan with no review that was
 * never reviewed. The one place a review is put into words, for the timeline and the Changes page alike.
 */
export function reviewDraft(review: Task['latest_review_result'], blockedReason: string): FlowDraft | null {
  if (blockedReason && !review) return null
  return {
    key: 'review',
    label: 'Code review',
    page: 'changes',
    href: null,
    // Asked for, or asked again: the review itself. Notes to act on: acting on them, beside asking again.
    actionQuery:
      review === 'pending' || review === 'approved' ? null : review === 'changes_requested' ? 'review' : 'code review',
    standing:
      review === 'approved'
        ? 'done'
        : review === 'changes_requested' || review === 'incomplete'
          ? 'stuck'
          : review === 'pending'
            ? 'here'
            : 'ahead',
    value:
      review === 'approved'
        ? 'Approved'
        : review === 'changes_requested'
          ? 'Changes asked for'
          : review === 'incomplete'
            ? 'Did not finish'
            : review === 'pending'
              ? 'Reading it now'
              : 'Not requested',
    title:
      review === 'approved'
        ? 'The code is approved'
        : review === 'changes_requested'
          ? 'Address the review notes'
          : review === 'incomplete'
            ? 'Request the review again'
            : review === 'pending'
              ? 'The code is being reviewed'
              : 'Request a code review',
    hint:
      review === 'approved'
        ? 'The reviewer read the change and found nothing to fix.'
        : review === 'changes_requested'
          ? 'Ask the agent to act on the notes, then request review again.'
          : review === 'incomplete'
            ? 'The last pass stopped before the end. It was our fault, not the change.'
            : review === 'pending'
              ? 'The reviewer is reading the change. Nothing to do yet.'
              : 'The reviewer reads the pull request and approves it or leaves notes.',
    holder: review === 'pending' ? 'reviewer' : 'you',
  }
}
