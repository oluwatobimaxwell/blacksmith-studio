import { LatestReviewResultEnum, TaskStatusEnum, type Task } from '@blacksmith/api'
import type { ActiveRun } from '@/api/hooks/tasks'
import type { WorkstripNextStep } from '@blacksmith/common'

/** What the panel's buttons do, or `null` when the step is a wait
 *  rather than an action. The rail maps these onto controls that
 *  already exist — nothing here owns a mutation.
 *
 *  The last two are the exception, and deliberately so: they name a
 *  run that nothing dispatches yet. They exist as names so the panel
 *  can offer them and `useTaskProgress` has one place to grow a
 *  mutation into. */
export type NextStepAction =
  'create-branch' | 'open-pr' | 'request-review' | 'move-to-done' | 'move-to-plan' | 'open-run-studio' | 'approve-draft'

/** The one thing to do next, as the status band shows it. On a ticket a
 *  teammate is writing, the secondary action is the work area. */
export interface NextStep extends WorkstripNextStep<NextStepAction> {
  /** The run going on this ticket right now, shown under the words. */
  liveRun?: ActiveRun | null
}

interface NextStepInput {
  task: Task
  isGithubConnected: boolean
  /** A review is running right now (the active-reviews snapshot).
   *  Beats the stored verdict, which is the *previous* round's. */
  isUnderReview: boolean
  isReadOnly: boolean
  /** Why nobody reviews this ticket (the plan has no code review);
   *  empty when somebody does. */
  reviewBlockedReason?: string
}

const CLOSED: TaskStatusEnum[] = [TaskStatusEnum.DONE, TaskStatusEnum.CANCELLED]

function step(over: Partial<NextStep> & Pick<NextStep, 'title'>): NextStep {
  return {
    body: '',
    action: null,
    actionLabel: '',
    secondaryAction: null,
    secondaryLabel: '',
    isOurFault: false,
    ...over,
  }
}

/**
 * The one thing to do next on this task.
 *
 * The page has always held every fact needed to work this out — status,
 * branch, PR, the reviewer's verdict — scattered across a header and
 * three rail sections, leaving the apprentice to assemble the workflow
 * themselves. They are in their first months of the profession; the
 * branch → PR → review → done loop is not yet muscle memory, and the
 * commonest failure was reaching for Done and being refused by a gate
 * they had no way of anticipating.
 *
 * Order is the whole design: the first unmet precondition wins, so the
 * panel always names something that can actually be done now. A stored
 * verdict is only consulted once a PR exists to have been reviewed.
 *
 * The copy is the agent talking to the ticket's owner, first person
 * and direct: written as system prose it read as a form telling you
 * which field to fill in next. It speaks about the reviewer in the
 * third person, since the reviewer is someone else.
 */
export function deriveNextStep({
  task,
  isGithubConnected,
  isUnderReview,
  isReadOnly,
  reviewBlockedReason = '',
}: NextStepInput): NextStep | null {
  if (CLOSED.includes(task.status)) return null
  if (isReadOnly) return null

  if (!isGithubConnected) {
    return step({
      title: 'Sit tight, this one is on me',
      body:
        "The project isn't wired up to GitHub yet, so branches and pull " + "requests aren't open to you. I'm on it.",
      isOurFault: true,
    })
  }

  if (!task.github_branch) {
    return step({
      title: 'Start by cutting a branch',
      body:
        "It keeps your work separate from everyone else's until it's ready " +
        "to merge. Name it after the ticket and you'll thank yourself " +
        'later.',
      action: 'create-branch',
      actionLabel: 'Create branch',
    })
  }

  if (!task.github_pr_url) {
    return step({
      title: 'Open a pull request when you have pushed',
      body:
        "Get at least one commit up, then open the PR. That's what " +
        "the reviewer reads, so it's how you ask for a review.",
      action: 'open-pr',
      actionLabel: 'Open pull request',
    })
  }

  // Nobody reviews on this plan, so there is nothing to hand over: the
  // PR closes the ticket when they say the work is finished.
  if (reviewBlockedReason && !isUnderReview) {
    return step({
      title: 'Close it when you are happy with it',
      body:
        `${reviewBlockedReason} Nobody will review this pull request, so ` +
        'move it to Done when the work is finished.',
      action: 'move-to-done',
      actionLabel: 'Move to Done',
    })
  }

  // A review in flight beats the stored verdict — that one belongs to
  // the previous round and is about to be replaced.
  if (isUnderReview) {
    return step({
      title: 'The reviewer is reading it now',
      body: 'Nothing for you to do while it works. Its notes land on the ' + 'PR and in the comments below.',
    })
  }

  switch (task.latest_review_result) {
    case LatestReviewResultEnum.CHANGES_REQUESTED:
      return step({
        // Imperative, and deliberately not a restatement of the
        // verdict chip beside the title: that says what happened,
        // this says what to do about it.
        title: "Work through the reviewer's notes",
        body:
          "They're on the PR and in the comments below. Push your fixes, " +
          "then ask it for another look. That's normal, and it's how " +
          'the work gets good.',
        action: 'request-review',
        actionLabel: 'Request new review',
      })

    case LatestReviewResultEnum.INCOMPLETE:
      return step({
        title: 'Ask the reviewer for another pass',
        body:
          "Its review didn't finish, and that's our end rather than " +
          "anything you did. Nothing's been read yet, so there's " +
          'nothing in your code to fix for it.',
        action: 'request-review',
        actionLabel: 'Request new review',
        isOurFault: true,
      })

    case LatestReviewResultEnum.APPROVED:
      return step({
        title: 'Close it out',
        body: "The reviewer found nothing to fix, so you're clear to " + 'move this to Done. Good work.',
        action: 'move-to-done',
        actionLabel: 'Move to Done',
      })

    case LatestReviewResultEnum.PENDING:
      return waitingOnReview()
  }

  // PR is up and nobody has asked for a review yet.
  return step({
    title: 'Hand it over when you are happy with it',
    body: 'Request a review and the reviewer picks up the PR.',
    action: 'request-review',
    actionLabel: 'Request a review',
  })
}

/** A review asked for and not yet posted: the reviewer has it. */
function waitingOnReview(): NextStep {
  return step({
    title: 'The reviewer has it',
    body: 'It picks it up shortly. Its notes land on the PR and in the ' + 'comments below.',
  })
}
