import type { CodebaseAccessStatus } from '@blacksmith/api'

export type CodebaseTone = 'success' | 'warning' | 'danger' | 'pending' | 'neutral'

export interface CodebaseSummary {
  /** The state in two or three words: "Ready", "Build failed". */
  headline: string
  /** One line under it when the state needs explaining. */
  detail: string | null
  tone: CodebaseTone
  /** "13h ago", for the last time the checkout was made current. */
  synced: string | null
  /** Short commit hash the checkout is sitting at. */
  commit: string | null
  /** Branch the checkout is on. Null for a detached checkout, and
   *  for snapshots taken before the branch was recorded. */
  branch: string | null
  /** A build can be asked for: the repo is reachable and none is
   *  already running. */
  canRebuild: boolean
  /** A rebuild is already running. Distinct from `canRebuild`, which
   *  says whether asking for one would do anything: while the sandbox
   *  is building, the answer to both is no, but only one of them means
   *  "wait". A control that reads `canRebuild` alone vanishes the
   *  moment it is pressed. */
  isBuilding: boolean
}

/**
 * The codebase as a state plus the facts behind it: whether the team
 * can read the repository, when it last did and at which commit.
 * `relative` turns a timestamp into "13h ago"; injected so the
 * sentence can be tested without a clock.
 */
export function describeCodebaseStatus(
  status: CodebaseAccessStatus | undefined,
  relative: (timestamp: string) => string | null,
): CodebaseSummary {
  const bare = {
    synced: null,
    commit: null,
    branch: null,
    canRebuild: false,
    isBuilding: false,
  }
  if (!status) {
    return { headline: 'Checking…', detail: null, tone: 'neutral', ...bare }
  }
  if (!status.repo_linked) {
    return {
      headline: 'No repository connected',
      detail: 'Connect one so the team can read the code.',
      tone: 'warning',
      ...bare,
    }
  }
  if (!status.app_installed) {
    return {
      headline: 'GitHub app not installed',
      detail: 'The team cannot read the repository until it is.',
      tone: 'warning',
      ...bare,
    }
  }
  const synced = status.captured_at ? relative(status.captured_at) : null
  const commit = status.commit_sha ? status.commit_sha.slice(0, 7) : null
  const branch = status.branch || null
  switch (status.snapshot_state) {
    case 'ready':
      return {
        headline: 'Ready',
        detail: null,
        tone: 'success',
        synced,
        commit,
        branch,
        canRebuild: true,
        isBuilding: false,
      }
    case 'pending':
      return {
        headline: 'Building the sandbox…',
        detail: 'Pulling a fresh copy of the repository.',
        tone: 'pending',
        synced,
        commit,
        branch,
        canRebuild: false,
        isBuilding: true,
      }
    case 'failed':
      return {
        headline: 'Build failed',
        detail: status.failure_reason || null,
        tone: 'danger',
        synced,
        commit,
        branch,
        canRebuild: true,
        isBuilding: false,
      }
    default:
      return {
        headline: 'Not built yet',
        detail: null,
        tone: 'neutral',
        synced,
        commit,
        branch,
        canRebuild: true,
        isBuilding: false,
      }
  }
}
