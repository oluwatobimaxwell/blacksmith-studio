import type { DateRange } from '../../hooks/use-date-range'

/** One thing on a dashboard that wants acting on now. */
export interface AttentionItem {
  id: string
  tone: 'danger' | 'warning'
  /** What kind of thing it is, in a few words: "Gone quiet". Items of
   *  one topic are counted together in the one-line summary. */
  topic: string
  message: string
  /** The why, under the message, when there is more to say. */
  detail?: string
  actionLabel: string
  href: string
}

/** Where a dashboard's rows lead. Each app builds these from its own
 *  paths, so the dashboards never import an app's router. */
export interface OverviewLinks {
  /** The workspace's cohorts or work trials. */
  programs: string
  program: (programId: string) => string
  /** The workspace's subscription and its budgets. */
  subscription: string
  budgets: string
  /** The workspace's projects. */
  projects: string
  /** The workspace's members. */
  members: string
  /** A member's page, opened over the dashboard. */
  member: (memberId: string) => string
  project: (projectId: string) => string
  /** A hiring workspace's jobs, in an app that has them. */
  jobs?: JobLinks
}

/** Where a hiring dashboard's job rows lead. */
export interface JobLinks {
  list: string
  create: string
  job: (jobId: string) => string
  applicant: (jobId: string, applicationId: string) => string
}

export interface OverviewProps {
  orgId: string
  /** The workspace-wide alerts (billing, invitations), already
   *  resolved to links. Each dashboard adds its own after them. */
  attention: AttentionItem[]
  links: OverviewLinks
  /** The window the figures cover, picked in the page's header. */
  range: DateRange
}
