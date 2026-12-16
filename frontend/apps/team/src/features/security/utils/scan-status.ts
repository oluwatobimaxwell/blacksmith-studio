import type { SecurityOverview } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common/utils'

/** Where scanning stands, as the header's pill shows it. */
export interface ScanStatus {
  label: string
  dot: 'working' | 'pending' | 'success' | 'danger' | null
}

export function scanStatus(overview: SecurityOverview): ScanStatus {
  if (overview.scan_under_way) {
    return overview.scan_under_way.status === 'running'
      ? { label: 'Scanning now', dot: 'working' }
      : { label: 'Scan waiting to start', dot: 'pending' }
  }
  const latest = overview.latest_scan
  if (!latest) return { label: 'Not scanned yet', dot: null }
  if (latest.status === 'failed') return { label: 'Last scan failed', dot: 'danger' }
  return { label: `Scanned ${formatRelativeTime(latest.ended_at ?? latest.created_at)}`, dot: 'success' }
}
