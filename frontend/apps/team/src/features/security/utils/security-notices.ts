import { ScheduleEnum, type SecurityOverview } from '@blacksmith/api'

/** One notice over the security center: how serious it is, what it says, and whether it offers a scan. */
export interface SecurityNotice {
  key: string
  variant: 'danger' | 'warning' | 'neutral'
  title: string
  description: string
  /** It offers Scan now, as the way to clear it. */
  offersScan: boolean
  /** It can be put away, and stays away, under this key. */
  dismissKey?: string
}

const ORDER: Record<SecurityNotice['variant'], number> = { danger: 0, warning: 1, neutral: 2 }

/** What the reader should know before reading the map, the most serious first: the last scan failed, scans are off,
 *  or the map is drawn from findings alone. */
export function securityNotices(overview: SecurityOverview): SecurityNotice[] {
  const latest = overview.latest_scan
  const notices: SecurityNotice[] = []
  if (latest?.status === 'failed') {
    notices.push({
      key: 'failed',
      variant: 'danger',
      title: 'The last scan did not finish',
      offersScan: !overview.scan_under_way,
      description: latest.message || 'Something went wrong while scanning. What is shown is from the scan before.',
    })
  }
  if (overview.settings?.scan_on_push === false && overview.settings.schedule === ScheduleEnum.OFF) {
    notices.push({
      key: 'off',
      variant: 'warning',
      title: 'Automatic scans are off',
      offersScan: false,
      description:
        'Neither pushes nor a schedule scan this project. Scan now still works, and Security settings turns them back on.',
    })
  }
  if (latest?.status === 'done' && !latest.project_map?.areas?.length) {
    notices.push({
      key: 'no-map',
      variant: 'neutral',
      title: 'The map shows only where threats were found',
      offersScan: !overview.scan_under_way,
      description: 'This scan ran before the map was kept. Scan again to see every folder and configuration file.',
      dismissKey: `security:no-map:${latest.id}`,
    })
  }
  return notices.sort((a, b) => ORDER[a.variant] - ORDER[b.variant])
}
