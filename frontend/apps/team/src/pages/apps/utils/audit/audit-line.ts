import type { AppAuditEntry } from '@blacksmith/api'
import type { BadgeIntent } from '@blacksmith/ui-kit'
import { AUDIT_TITLES } from './audit-titles'
import { auditSummary } from './audit-summary'

/** One line of an app's Activity. */
export interface AuditLine {
  id: string
  action: AppAuditEntry['action']
  title: string
  /** What it called, such as `GET tickets/` or a tool's name; '' for a change made to the app. */
  target: string
  /** Who it was for, in which project, at which version, and what it kept of the call. */
  meta: string
  at: string
  /** Only for a call that did not go through. */
  outcome: { label: string; intent: BadgeIntent } | null
}

const OUTCOMES: Record<AppAuditEntry['outcome'], AuditLine['outcome']> = {
  done: null,
  refused: { label: 'Refused', intent: 'warning' },
  failed: { label: 'Failed', intent: 'danger' },
}

export function auditLineOf(entry: AppAuditEntry): AuditLine {
  const meta = [entry.user, entry.project, entry.version && `v${entry.version}`, auditSummary(entry.details)]
  return {
    id: entry.id,
    action: entry.action,
    title: AUDIT_TITLES[entry.action],
    target: entry.target,
    meta: meta.filter(Boolean).join(' · '),
    at: entry.created_at,
    outcome: OUTCOMES[entry.outcome],
  }
}

export function auditHighlightOf(entry: AppAuditEntry): AuditLine {
  const line = auditLineOf(entry)
  return entry.action === 'updated' && entry.version
    ? { ...line, title: `Updated to v${entry.version}`, meta: '' }
    : line
}
