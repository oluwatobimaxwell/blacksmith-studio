import type { AppAuditEntryActionEnum } from '@blacksmith/api'

/** What each kind of audit entry says the app did, or what was done to it. */
export const AUDIT_TITLES: Record<AppAuditEntryActionEnum, string> = {
  api_call: 'Called Studio',
  tool_call: 'Ran a tool',
  ai_call: 'Asked the AI',
  email_sent: 'Sent email',
  installed: 'Added',
  updated: 'Updated',
  permissions_changed: 'Permissions changed',
  projects_changed: 'Projects changed',
  suspended: 'Suspended',
  resumed: 'Resumed',
  removed: 'Removed',
}
