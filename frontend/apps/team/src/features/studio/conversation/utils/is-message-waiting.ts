import type { TaskMessage } from '@blacksmith/api'

/** Sent, and not yet read by any of the teammate's turns. */
export function isMessageWaiting(message: TaskMessage): boolean {
  return !message.delivered_at
}
