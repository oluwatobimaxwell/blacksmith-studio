import type { AttentionItem } from '../../types'

/** Dashboards say nothing about credits; those alerts stay on the
 *  workspace badge and the Subscription page. */
const CREDIT_ALERTS = new Set(['low-balance', 'budget'])

/** The workspace alerts' topics, for the one-line summary. */
const ALERT_TOPICS: Record<string, string> = {
  expired: 'Trial ended',
  'past-due': 'Payment past due',
  trial: 'Trial ends soon',
  canceling: 'Plan ending',
  pending: 'Pending invites',
}

type WorkspaceAlert = Omit<AttentionItem, 'href' | 'detail' | 'topic'>

/** The workspace alerts a dashboard shows, each with its link. */
export function toAttentionItems<T extends WorkspaceAlert>(alerts: T[], hrefOf: (alert: T) => string): AttentionItem[] {
  return alerts
    .filter((alert) => !CREDIT_ALERTS.has(alert.id))
    .map((alert) => ({
      id: alert.id,
      tone: alert.tone,
      topic: ALERT_TOPICS[alert.id] ?? alert.message,
      message: alert.message,
      actionLabel: alert.actionLabel,
      href: hrefOf(alert),
    }))
}
