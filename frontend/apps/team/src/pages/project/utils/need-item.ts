import type { Task } from '@blacksmith/api'

export type NeedKind =
  'outage' | 'security' | 'security_minor' | 'review' | 'blocked' | 'attention' | 'environment' | 'task'

/** One thing that waits on the reader, with why and the one move to make. */
export interface NeedItem {
  key: string
  kind: NeedKind
  code: string
  title: string
  why: string
  action: string
  href: string
  /** The colour of why it waits, when that has its own, as the ticket shows it: "Changes requested" in danger. */
  tone?: string
  /** The ticket it is about, for the kinds that are one. */
  task?: Task
}
