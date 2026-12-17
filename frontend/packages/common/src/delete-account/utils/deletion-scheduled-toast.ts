import { formatLongDate } from '../../utils/format-long-date'

/** What we say as they are signed out: when it goes, and how to keep it. */
export function deletionScheduledToast(scheduledFor: string | null | undefined) {
  return {
    intent: 'info' as const,
    title: 'Your account will be deleted',
    description: scheduledFor
      ? `On ${formatLongDate(scheduledFor)}. Sign in before then to keep it.`
      : 'Sign in within 14 days to keep it.',
  }
}
