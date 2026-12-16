import { Alert } from '@blacksmith/ui-kit'
import { serverOfflineLine } from '../utils/server-offline-line'

/** Over the services while their server is not connected: what they show is only its last report. */
export function ServerOfflineNotice({ reportedAt }: { reportedAt: string | null }) {
  return <Alert intent="warning">{serverOfflineLine(reportedAt)}</Alert>
}
