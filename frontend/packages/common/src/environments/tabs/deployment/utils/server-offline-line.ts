import { formatRelativeTime } from '../../../../utils/format-relative-time'

/** Why the services shown may not be running: their server is not connected, and what is shown is its last report. */
export function serverOfflineLine(reportedAt: string | null | undefined): string {
  const when = reportedAt ? `, ${formatRelativeTime(reportedAt)}` : ''
  return `The server is offline. These are its services as it last reported them${when}, and they may not be running now.`
}
