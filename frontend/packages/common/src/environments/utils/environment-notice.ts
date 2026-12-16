/** Something about an environment that its readers should see beside its status, most urgent first. */
export type EnvironmentNoticeKind = 'deploying' | 'failed' | 'down' | 'degraded' | 'redeploy' | 'no_servers' | 'refused'

export type EnvironmentNoticeTone = 'danger' | 'warning' | 'working' | 'muted'

export interface EnvironmentNotice {
  kind: EnvironmentNoticeKind
  tone: EnvironmentNoticeTone
  text: string
  /** The deploy it is about, for a deploy running or failed. */
  deploymentId?: string
}

/** The notices that ask someone to act: what Needs you lists and what an environment's trouble count counts. */
export const ACTIONABLE_NOTICES = [
  'failed',
  'down',
  'degraded',
  'redeploy',
  'no_servers',
] as const satisfies readonly EnvironmentNoticeKind[]

export type ActionableNoticeKind = (typeof ACTIONABLE_NOTICES)[number]

/** Whether a notice asks someone to act. */
export function isActionable(notice: EnvironmentNotice): notice is EnvironmentNotice & { kind: ActionableNoticeKind } {
  return (ACTIONABLE_NOTICES as readonly EnvironmentNoticeKind[]).includes(notice.kind)
}
