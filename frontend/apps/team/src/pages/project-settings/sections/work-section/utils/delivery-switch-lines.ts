import pluralize from 'pluralize'
import { DeliveryModeEnum, type SwitchPlan } from '@blacksmith/api'
import { formatList } from '@blacksmith/common/utils'
import { TASK_STATUS_META } from '@/shared/utils'

/** A switch's preview as sentences, one per kind of change, leaving out the kinds it does not make. */
export function deliverySwitchLines(plan: SwitchPlan): string[] {
  const toFlow = plan.to === DeliveryModeEnum.FLOW
  const tickets = plan.tickets
    .map(({ status, count }) => `${pluralize('ticket', count, true)} to ${TASK_STATUS_META[status].label}`)
    .join(', ')
  const lines = [
    tickets && (toFlow ? `Onto the board: ${tickets}.` : `Back to sprints: ${tickets}.`),
    plan.goals.length > 0 &&
      (toFlow ? `Become goals: ${formatList(plan.goals)}.` : `Goals closed: ${formatList(plan.goals)}.`),
    plan.sprints_completed.length > 0 && `Completed: ${formatList(plan.sprints_completed)}.`,
    plan.sprints_archived.length > 0 && `Archived: ${formatList(plan.sprints_archived)}.`,
    plan.sprints_restored.length > 0 && `Reopened: ${formatList(plan.sprints_restored)}.`,
    plan.kept_on_backlog > 0 &&
      `${pluralize('ticket', plan.kept_on_backlog, true)} with no sprint to go back to wait on the backlog.`,
    plan.calls_cancelled > 0 && `${pluralize('booked call', plan.calls_cancelled, true)} cancelled.`,
    plan.dependencies_dropped.length > 0 &&
      `Dependencies removed, their tickets ending on different sprints: ${formatList(
        plan.dependencies_dropped.map(({ ticket, needs }) => `${ticket} needs ${needs}`),
      )}.`,
  ]
  return lines.filter((line): line is string => !!line)
}
