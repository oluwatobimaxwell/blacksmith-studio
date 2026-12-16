import { LatestReviewResultEnum, TaskStatusEnum, type Task } from '@blacksmith/api'
import type { ActiveRun } from '@/api/hooks/tasks'
import type { NextStep, NextStepAction } from './derive-next-step'

interface TeammateStepInput {
  task: Task
  isGithubConnected: boolean
  isUnderReview: boolean
  isReadOnly: boolean
  /** The teammate's run on this ticket, going or queued, if there is one. */
  liveRun?: ActiveRun | null
  /** With QA on: the test cases, and how many are left to pass. */
  qa?: { total: number; left: number } | null
}

/** Who the panel's copy comes from: the agent doing the work, or the reviewer reading it. */
export type StepSpeaker = 'agent' | 'reviewer'

export interface TeammateStep extends NextStep {
  speaker: StepSpeaker
}

const CLOSED: TaskStatusEnum[] = [TaskStatusEnum.DONE, TaskStatusEnum.CANCELLED]

const OPEN_CHAT = 'Open chat'

/** A step that also asks something of the owner: the chat with the teammate stays the main way forward, the work
 *  being theirs, and what the step asks sits beside it. */
function chatFirst(
  action: NextStepAction,
  actionLabel: string,
): Pick<TeammateStep, 'action' | 'actionLabel' | 'secondaryAction' | 'secondaryLabel'> {
  return { action: 'open-run-studio', actionLabel: OPEN_CHAT, secondaryAction: action, secondaryLabel: actionLabel }
}

function step(over: Partial<TeammateStep> & Pick<TeammateStep, 'title' | 'speaker'>): TeammateStep {
  return {
    body: '',
    // The work area is where a teammate's ticket is started, watched
    // and decided, so it is the step unless the step names something
    // better. The one step that clears it is the one where no run can
    // start at all.
    action: 'open-run-studio',
    actionLabel: OPEN_CHAT,
    secondaryAction: null,
    secondaryLabel: '',
    isOurFault: false,
    ...over,
  }
}

/**
 * The same band, for a ticket somebody else is writing.
 *
 * `deriveNextStep` is the EM telling an apprentice what to do with
 * their own work, and almost none of that survives the change of
 * reader: "start by cutting a branch" is an instruction to somebody
 * who is not going to cut it. Here the owner is watching rather than
 * working, so most states are a report and the actions that remain
 * are the ones an owner actually holds — asking for a review, and
 * closing it out once it passes.
 *
 * Deliberately a sibling rather than a branch inside the other: the
 * two share a shape and share nothing else, and interleaving them
 * would make every sentence in both read as conditional on who is
 * holding the ticket.
 *
 * The teammate works when the owner chats with it in the studio, so
 * most steps point there.
 */
export function deriveTeammateStep({
  task,
  isGithubConnected,
  isUnderReview,
  isReadOnly,
  liveRun = null,
  qa = null,
}: TeammateStepInput): TeammateStep | null {
  // A closed ticket asks nothing more of anyone, but how it was done is
  // still worth reading, and the studio is the one place that shows it.
  // Before the read-only check: a finished ticket usually sits on a
  // sprint that has closed.
  if (CLOSED.includes(task.status)) return closed(task)
  if (isReadOnly) return null

  if (!isGithubConnected) {
    return step({
      speaker: 'agent',
      title: 'Sit tight, this one is on me',
      body: "The project isn't wired up to GitHub yet, so there is nowhere " + "for me to put the work. I'm on it.",
      isOurFault: true,
      // Nothing to watch: without a repository there is no run to
      // start, so the door would open on an empty room.
      action: null,
      actionLabel: '',
    })
  }

  // A review in flight beats the stored verdict — that one belongs to
  // the previous round and is about to be replaced.
  if (isUnderReview) {
    return step({
      speaker: 'reviewer',
      title: 'Reading the changes now',
      body: 'Nothing for you to do while I work. My notes land on the pull ' + 'request and in the comments below.',
    })
  }

  // Work in flight beats whatever the branch and pull request say: they
  // describe what was pushed, and the teammate is past that already.
  if (liveRun) {
    const isWaiting = liveRun.state !== 'running'
    return step({
      speaker: 'agent',
      title: isWaiting ? 'Waiting for my turn' : "I'm on it now",
      body: isWaiting
        ? 'I start as soon as there is room to run. Nothing for you to do.'
        : 'Watch each step land in the studio, or tell me more there while I work.',
      liveRun,
    })
  }

  if (task.github_pr_url) {
    return afterPr({ task, qa })
  }

  if (!task.github_branch) {
    return step({
      speaker: 'agent',
      title: 'Tell me what to build',
      body:
        'Open the studio and tell me what you want done on this ticket. ' +
        "Every change I make is pushed to the ticket's branch.",
    })
  }

  return step({
    speaker: 'agent',
    title: 'The branch is up',
    body: 'Keep going in the studio, and open the pull request there ' + 'when the change is ready for the reviewer.',
  })
}

/** Everything from the pull request onwards, where the owner starts
 *  having things to do again. */
function afterPr({ task, qa }: { task: Task; qa: { total: number; left: number } | null }): TeammateStep {
  switch (task.latest_review_result) {
    case LatestReviewResultEnum.CHANGES_REQUESTED:
      return step({
        speaker: 'reviewer',
        title: 'I left notes on the pull request',
        body:
          "They're on the PR and in the comments below. Ask the agent " +
          'to fix them in the studio, then send it back to me.',
        ...chatFirst('request-review', 'Request new review'),
      })

    case LatestReviewResultEnum.INCOMPLETE:
      return step({
        speaker: 'reviewer',
        title: 'Ask me for another pass',
        body:
          "My review didn't finish, and that was our end rather than " +
          'anything in the change. Nothing has actually been read ' +
          'yet, so there is nothing in it to fix for me.',
        ...chatFirst('request-review', 'Request new review'),
        isOurFault: true,
      })

    case LatestReviewResultEnum.APPROVED:
      // With QA on, somebody has to run the cases before it closes.
      if (qa && qa.left > 0) {
        return step({
          speaker: 'agent',
          title: 'Run the test cases, then close it out',
          body:
            `${qa.left} of ${qa.total} test cases are left to pass. Run each ` +
            'one and mark it in the studio. You can close the ticket once they all pass.',
        })
      }
      return step({
        speaker: 'agent',
        title: 'Take a look, then close it out',
        body:
          'The reviewer found nothing to fix in what I wrote. Read the ' +
          'change yourself before you close it: you own this ' +
          'ticket, and the review is its opinion rather ' +
          'than your sign-off.',
        ...chatFirst('move-to-done', 'Close it out'),
      })

    case LatestReviewResultEnum.PENDING:
      return waiting()
  }

  // PR is up and nobody has asked for a review yet.
  return step({
    speaker: 'agent',
    title: 'Send it for review when you are happy with it',
    body: 'My pull request is up. Request a review and the reviewer ' + 'picks it up.',
    ...chatFirst('request-review', 'Request a review'),
  })
}

function waiting(): TeammateStep {
  return step({
    speaker: 'reviewer',
    title: 'I have it',
    body: 'I pick it up shortly. My notes land on the pull request and ' + 'in the comments below.',
  })
}

/** Re-exported so callers importing the action type alongside this
 *  don't have to reach into the sibling. */
export type { NextStepAction }

function closed(task: Task): TeammateStep {
  const isDone = task.status === TaskStatusEnum.DONE
  return step({
    speaker: 'agent',
    title: isDone ? 'This one is done' : 'This one was cancelled',
    body: isDone
      ? 'Every step I took on it, from the first line to the review, is in the studio.'
      : 'Whatever I did before it stopped is in the studio.',
    actionLabel: 'See how it was done',
  })
}
