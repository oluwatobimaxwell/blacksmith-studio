import type { DeployTarget, OpenBySeverity, Task } from '@blacksmith/api'
import { isOpenTask, needsAttention, TASK_STATUS_META } from '@/shared/utils'
import { environmentNeeds } from './environment-needs'
import type { NeedItem, NeedKind } from './need-item'
import { securityNeeds } from './security-needs'

interface NeedsInput {
  tasks: Task[]
  environments: DeployTarget[]
  currentUserId: number | null
  /** Whether the reader manages the project, and so can redeploy and pick servers. */
  canManage: boolean
  taskHref: (task: Task) => string
  infrastructuresHref: string
  /** The project's open security findings by severity, unknown until read. */
  threats?: OpenBySeverity
  securityHref: string
}

const ORDER: Record<NeedKind, number> = {
  outage: 0,
  security: 1,
  environment: 2,
  blocked: 3,
  attention: 4,
  review: 5,
  security_minor: 6,
  task: 7,
}

/** A task the reader owns, so it is theirs to move. */
function isMine(task: Task, me: number | null): boolean {
  return me !== null && task.assignee_user === me
}

/**
 * What waits on the reader, worst first: security threats open while any is critical or high, an environment that needs someone to act (a failed deploy, what it serves
 * down or degraded, and for its managers a redeploy waiting or no servers), any task blocked on the sprint,
 * their own tasks sent back, overdue or due soon, their own pull requests approved and waiting to be merged, threats open that are only medium or low, then the
 * rest of their own open tasks on the sprint.
 */
export function needsYou({
  tasks,
  environments,
  currentUserId,
  canManage,
  taskHref,
  infrastructuresHref,
  threats,
  securityHref,
}: NeedsInput): NeedItem[] {
  const items: NeedItem[] = [
    ...securityNeeds(threats, securityHref),
    ...environmentNeeds(environments, canManage, infrastructuresHref),
  ]
  for (const { task, reason, tone } of needsAttention(tasks)) {
    const blocked = task.status === 'blocked'
    if (!blocked && !isMine(task, currentUserId)) continue
    items.push({
      key: `task-${task.id}`,
      kind: blocked ? 'blocked' : 'attention',
      code: task.code,
      title: task.title,
      why: blocked
        ? 'Blocked: open it to see what it waits on.'
        : `${reason}${tone === 'danger' ? '.' : ', and yours.'}`,
      action: blocked ? 'Unblock' : 'Open',
      href: taskHref(task),
      task,
    })
  }
  for (const task of tasks) {
    if (task.status !== 'in_review' || task.latest_review_result !== 'approved' || !isMine(task, currentUserId))
      continue
    items.push({
      key: `review-${task.id}`,
      kind: 'review',
      code: task.code,
      title: task.title,
      why: 'The review passed. Merge it when you are happy with it.',
      action: 'Review',
      href: taskHref(task),
      task,
    })
  }
  const listed = new Set(items.map((item) => item.href))
  for (const task of tasks) {
    if (!isOpenTask(task) || task.status === 'draft' || !isMine(task, currentUserId) || listed.has(taskHref(task)))
      continue
    items.push({
      key: `mine-${task.id}`,
      kind: 'task',
      code: task.code,
      title: task.title,
      why: `${TASK_STATUS_META[task.status].label}, and yours.`,
      action: 'Open',
      href: taskHref(task),
      task,
    })
  }
  return items.sort((a, b) => ORDER[a.kind] - ORDER[b.kind])
}
