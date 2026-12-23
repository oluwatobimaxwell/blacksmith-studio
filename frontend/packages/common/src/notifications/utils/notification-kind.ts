import {
  Bell,
  CalendarClock,
  Code2,
  CreditCard,
  FileText,
  Flag,
  MessageSquare,
  ShieldAlert,
  Users,
  type LucideIcon,
} from 'lucide-react'

/** How a notification is drawn: the glyph for what it is about, and the colour that says how much it asks. */
export interface NotificationKind {
  icon: LucideIcon
  /** A colour token; none for a quiet one. */
  color?: string
}

const SPRINT: NotificationKind = { icon: Flag, color: 'accent' }
const MEETING: NotificationKind = { icon: CalendarClock, color: 'success' }
const MISSED: NotificationKind = { icon: CalendarClock, color: 'warning' }
const MESSAGE: NotificationKind = { icon: MessageSquare, color: 'accent' }
const DOC: NotificationKind = { icon: FileText }
const CODE: NotificationKind = { icon: Code2 }
const BILLING: NotificationKind = { icon: CreditCard }
const BILLING_FAILED: NotificationKind = { icon: CreditCard, color: 'danger' }
const SECURITY: NotificationKind = { icon: ShieldAlert, color: 'warning' }
const PEOPLE: NotificationKind = { icon: Users }
const OTHER: NotificationKind = { icon: Bell }

const BY_EVENT: Record<string, NotificationKind> = {
  project_plan_ready: SPRINT,
  sprint_tasks_drafted: SPRINT,
  sprint_started: SPRINT,
  next_sprint_ready: SPRINT,
  sprint_completed: SPRINT,
  project_delivery_switched: SPRINT,
  sprint_ending_soon: { icon: Flag, color: 'warning' },
  sprint_score_ready: SPRINT,
  pending_signals_review: SPRINT,
  competency_level_up: SPRINT,
  sprint_kickoff_scheduled: MEETING,
  sprint_missed_retro: MISSED,
  meeting_scheduled: MEETING,
  meeting_reminder_15m: MEETING,
  meeting_starting_now: MEETING,
  meeting_missed: MISSED,
  meeting_completed_summary: MEETING,
  call_ended_summary: MEETING,
  channel_mentioned: MESSAGE,
  dm_unread_digest: MESSAGE,
  doc_published: DOC,
  doc_digest: DOC,
  codebase_study_done: CODE,
  project_setup_incomplete_nudge: CODE,
  payment_succeeded: BILLING,
  plan_changed: BILLING,
  trial_ending: { icon: CreditCard, color: 'warning' },
  subscription_cancelled: BILLING,
  payment_failed: BILLING_FAILED,
  payment_failed_reminder: BILLING_FAILED,
  new_device_sign_in: SECURITY,
  email_verify: SECURITY,
  password_reset: SECURITY,
}

/** What a notification is about, by its event, for its row's tile; a bell for anything else. */
export function notificationKind(eventKind: string): NotificationKind {
  if (BY_EVENT[eventKind]) return BY_EVENT[eventKind]
  return eventKind.startsWith('academy_') || eventKind === 'account_welcome' ? PEOPLE : OTHER
}
