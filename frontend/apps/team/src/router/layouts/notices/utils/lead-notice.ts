export type NoticeKind = 'github' | 'codeSandbox' | 'working'

/** Which notice the bar shows whole: what needs fixing before who is working. */
export function leadNotice(notices: Record<NoticeKind, unknown>): NoticeKind | null {
  if (notices.github) return 'github'
  if (notices.codeSandbox) return 'codeSandbox'
  if (notices.working) return 'working'
  return null
}
