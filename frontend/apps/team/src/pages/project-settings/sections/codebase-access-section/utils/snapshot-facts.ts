import type { CodebaseAccessStatus } from '@/api/hooks/projects'
import { formatRelativeTime } from '@/shared/utils'

/** A build's state in a word. */
function readableState(state: string | undefined): string {
  switch (state) {
    case 'ready':
      return 'Ready'
    case 'pending':
      return 'Building…'
    case 'failed':
      return 'Failed'
    default:
      return 'Not built yet'
  }
}

/** The Code Sandbox as rows: its state, when it was last built, and from which commit. */
export function snapshotFacts(
  status: CodebaseAccessStatus | undefined,
): { label: string; value: string; isMono?: boolean }[] {
  const built = status?.captured_at ? formatRelativeTime(status.captured_at) : null
  return [
    { label: 'State', value: readableState(status?.snapshot_state) },
    { label: 'Last built', value: built ?? (status?.snapshot_state === 'pending' ? 'In progress…' : 'Never') },
    { label: 'Commit', value: status?.commit_sha ? status.commit_sha.slice(0, 7) : 'None yet', isMono: true },
  ]
}
