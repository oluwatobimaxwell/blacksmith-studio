import type { DomainEnum, LatestReviewResultEnum, TaskPriorityEnum, TaskStatusEnum } from '@blacksmith/api'
import type { BadgeIntent } from '@blacksmith/ui-kit'

export interface TaskStatusMeta {
  label: string
  dotColor: string
  badgeIntent: BadgeIntent
  tone: 'neutral' | 'primary' | 'warning' | 'danger' | 'success'
  /** What the status means, for someone meeting the word for the
   *  first time. Surfaced in the status menu on the task page — the
   *  board lanes carry the same glosses. */
  meaning: string
}

/**
 * The statuses a person may pick by hand.
 *
 * Deliberately not every `TaskStatusEnum`: `walkthrough` is entered by
 * Lars approving the PR and left by him closing the conversation, so
 * offering it in the status menu would invite someone to skip the one
 * step it exists to enforce. The menu is for moves a person makes.
 * QA and design review are entered as the work passes each check, and a
 * person may still move a ticket there by hand.
 */
export const TASK_STATUS_ORDER: TaskStatusEnum[] = [
  'draft',
  'todo',
  'in_progress',
  'in_review',
  'qa',
  'design_review',
  'blocked',
  'done',
  'cancelled',
]

/** Flow's stages in the order work moves through them, Backlog to Done. Maintain sits apart from them. */
export const FLOW_STAGE_ORDER = ['backlog', 'plan', 'specs', 'build', 'review', 'test', 'deploy', 'done'] as const

/** The stage a Flow ticket goes to after this one, or null after the last, or for a stage outside the order. */
export function nextFlowStage(stage: string): string | null {
  const at = FLOW_STAGE_ORDER.indexOf(stage as (typeof FLOW_STAGE_ORDER)[number])
  return at >= 0 && at < FLOW_STAGE_ORDER.length - 1 ? FLOW_STAGE_ORDER[at + 1]! : null
}

/** The statuses a person may pick by hand on a Flow project: its stages in order, then Maintain and Cancelled.
 *  Blocked is a flag on Flow, not a stage. */
const FLOW_STATUS_ORDER: TaskStatusEnum[] = [...FLOW_STAGE_ORDER, 'maintain', 'cancelled']

/** The statuses offered for a ticket, by how its project runs. */
export const pickableStatuses = (isFlow: boolean): TaskStatusEnum[] => (isFlow ? FLOW_STATUS_ORDER : TASK_STATUS_ORDER)

export const TASK_STATUS_META: Record<TaskStatusEnum, TaskStatusMeta> = {
  draft: {
    meaning: 'Not ready to be picked up yet.',
    label: 'Draft',
    dotColor: 'ink.faint',
    badgeIntent: 'neutral',
    tone: 'neutral',
  },
  backlog: {
    meaning: 'Waiting to be planned. Nobody has said yet why it matters.',
    label: 'Backlog',
    dotColor: 'ink.faint',
    badgeIntent: 'neutral',
    tone: 'neutral',
  },
  plan: {
    meaning: 'Someone is writing down what it is for and how to tell it worked.',
    label: 'Plan',
    dotColor: 'border',
    badgeIntent: 'neutral',
    tone: 'neutral',
  },
  specs: {
    meaning: 'The plan is approved. Someone is writing the spec, and building starts once it is approved.',
    label: 'Specs',
    dotColor: 'border',
    badgeIntent: 'neutral',
    tone: 'neutral',
  },
  build: {
    meaning: 'The spec is approved. The code is being written.',
    label: 'Build',
    dotColor: 'accent',
    badgeIntent: 'primary',
    tone: 'primary',
  },
  review: {
    meaning: 'The pull request is open. The code review and CI run on it, and it moves on once both pass.',
    label: 'Review',
    dotColor: 'warning',
    badgeIntent: 'warning',
    tone: 'warning',
  },
  test: {
    meaning: 'The code review and CI passed. Its test cases run, and it moves on once every case passes.',
    label: 'Test',
    dotColor: 'warning',
    badgeIntent: 'warning',
    tone: 'warning',
  },
  deploy: {
    meaning: 'Tested. The design is checked where it needs to be, then the owner accepts it and merges.',
    label: 'Deploy',
    dotColor: 'accent',
    badgeIntent: 'primary',
    tone: 'primary',
  },
  todo: {
    meaning: 'Ready for someone to start. Nobody is on it.',
    label: 'To do',
    dotColor: 'border',
    badgeIntent: 'neutral',
    tone: 'neutral',
  },
  in_progress: {
    meaning: 'Someone is actively working on it right now.',
    label: 'In progress',
    dotColor: 'accent',
    badgeIntent: 'primary',
    tone: 'primary',
  },
  in_review: {
    meaning: 'The pull request is with the reviewer, waiting on its read.',
    label: 'In review',
    dotColor: 'warning',
    badgeIntent: 'warning',
    tone: 'warning',
  },
  walkthrough: {
    meaning:
      'The code is approved. The reviewer is asking you to explain what you built and why: answer it and the ticket is done.',
    label: 'Walkthrough',
    dotColor: 'accent',
    badgeIntent: 'primary',
    tone: 'primary',
  },
  qa: {
    meaning: 'The code is approved. A person is running its test cases, and it moves on once every case passes.',
    label: 'QA',
    dotColor: 'accent',
    badgeIntent: 'primary',
    tone: 'primary',
  },
  design_review: {
    meaning: 'Tested and working. A person is checking how it looks, and approves it or asks for changes.',
    label: 'Design review',
    dotColor: 'accent',
    badgeIntent: 'primary',
    tone: 'primary',
  },
  blocked: {
    meaning: 'Stuck on something outside this task. Say what in the comments.',
    label: 'Blocked',
    dotColor: 'danger',
    badgeIntent: 'danger',
    tone: 'danger',
  },
  done: {
    meaning: 'Reviewed, approved and finished.',
    label: 'Done',
    dotColor: 'success',
    badgeIntent: 'success',
    tone: 'success',
  },
  maintain: {
    meaning: 'Something in production needs fixing: a security finding, a failed deploy or a service that is down.',
    label: 'Maintain',
    dotColor: 'danger',
    badgeIntent: 'danger',
    tone: 'danger',
  },
  cancelled: {
    meaning: 'Dropped. It will not be picked up again.',
    label: 'Cancelled',
    dotColor: 'ink.faint',
    badgeIntent: 'neutral',
    tone: 'neutral',
  },
}

export interface ReviewResultMeta {
  /** Two words at most. The board renders this at 11px. */
  label: string
  tone: string
  badgeIntent: BadgeIntent
  /** Plain English, for a tooltip or a subtitle. An apprentice meeting
   *  "changes requested" for the first time needs somewhere to find
   *  out what it means and what to do about it. */
  meaning: string
  /** Whether the apprentice has something to do. Drives emphasis on
   *  both surfaces — `false` states are reported quietly. */
  isActionable: boolean
}

/**
 * What the reviewer's verdict means, in one place.
 *
 * The board card and the ticket both say this, in different sizes and
 * with different chrome, and they must never say different things.
 * `incomplete` is the one that has to be got right: it is not a pass
 * and it is not in-flight, it means the reviewer fell over and nothing
 * was read. It used to be recorded as `approved`.
 */
export const REVIEW_RESULT_META: Record<LatestReviewResultEnum, ReviewResultMeta> = {
  approved: {
    label: 'Approved',
    tone: 'success',
    badgeIntent: 'success',
    meaning: 'The reviewer read this and found nothing to fix. It can move to Done.',
    isActionable: false,
  },
  changes_requested: {
    label: 'Changes requested',
    tone: 'danger',
    badgeIntent: 'danger',
    meaning:
      'The reviewer left notes on the PR. Push fixes, then request a new ' +
      'review. The task cannot move to Done until it has passed it.',
    isActionable: true,
  },
  incomplete: {
    label: 'Not reviewed',
    tone: 'warning',
    badgeIntent: 'warning',
    meaning:
      'The reviewer could not finish the review, and that is our end rather ' +
      'than anything you did. Nothing was read, so this cannot move ' +
      'to Done yet. Request a new review and it will take another ' +
      'pass.',
    isActionable: true,
  },
  pending: {
    label: 'Reviewing',
    tone: 'ink.muted',
    badgeIntent: 'neutral',
    meaning: 'The reviewer is reading the PR right now.',
    isActionable: false,
  },
  cancelled: {
    label: 'Review stopped',
    tone: 'warning',
    badgeIntent: 'warning',
    meaning:
      'Somebody stopped this review before it finished, so nothing ' +
      'was read and nothing was posted. Request a new one whenever ' +
      'the change is ready.',
    isActionable: true,
  },
}

/** The subset of `Sprint['task_counts']` progress cares about. Kept
 *  structural so callers can pass the API type straight in. */
interface ProgressCounts {
  total: number
  completed: number
  cancelled: number
}

export interface SprintProgress {
  /** Tasks that still count — cancelled work is neither owed nor
   *  delivered, so it leaves the denominator entirely. */
  inScope: number
  done: number
  open: number
  pct: number
  isAllDone: boolean
}

/**
 * Sprint completion, derived in one place.
 *
 * `task_counts.total` is every row on the sprint, cancelled included.
 * Dividing by it means one cancelled task pins the bar below 100%
 * forever and the completion prompt never fires — and it disagrees
 * with the server, whose `complete-when-ready` gate counts cancelled
 * work as closed. Every progress read goes through here so the next
 * terminal status only has to be handled once.
 */
export function sprintProgress(counts: ProgressCounts): SprintProgress {
  const inScope = Math.max(0, counts.total - counts.cancelled)
  const done = Math.min(counts.completed, inScope)
  const open = Math.max(0, inScope - done)
  return {
    inScope,
    done,
    open,
    pct: inScope > 0 ? (done / inScope) * 100 : 0,
    isAllDone: inScope > 0 && open === 0,
  }
}

export interface TaskPriorityMeta {
  label: string
  color: string
  badgeIntent: BadgeIntent
}

export const TASK_PRIORITY_ORDER: TaskPriorityEnum[] = ['low', 'medium', 'high']

export const TASK_PRIORITY_META: Record<TaskPriorityEnum, TaskPriorityMeta> = {
  low: { label: 'Low', color: 'ink.faint', badgeIntent: 'neutral' },
  medium: { label: 'Medium', color: 'ink.muted', badgeIntent: 'primary' },
  high: { label: 'High', color: 'danger', badgeIntent: 'warning' },
}

/** The kinds of work a task can be, in the order a picker shows them. Generic last: it is what a task is before
 *  anyone says. */
export const TASK_DOMAIN_ORDER: DomainEnum[] = [
  'frontend',
  'backend',
  'fullstack',
  'database',
  'mobile',
  'design',
  'devops',
  'security',
  'qa',
  'ml',
  'ai_engineering',
  'generic',
]

/** Human labels for a task's kind of work. Keep in sync with the backend `TaskDomain` choices. */
export const TASK_DOMAIN_LABEL: Record<DomainEnum, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full-stack',
  database: 'Database',
  mobile: 'Mobile',
  design: 'Design',
  devops: 'DevOps',
  security: 'Security',
  qa: 'Quality Assurance',
  ml: 'ML',
  ai_engineering: 'AI Engineering',
  generic: 'General',
}
