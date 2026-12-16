import pluralize from 'pluralize'
import type { PrCheck, PrStatus } from '@blacksmith/api'

/** Whether the pull request can merge, as a reader is told it. */
export type MergeTone = 'success' | 'danger' | 'warning' | 'muted' | 'running'

const MERGEABLE: Record<string, { text: string; tone: MergeTone }> = {
  clean: { text: 'Ready to merge', tone: 'success' },
  unstable: { text: 'Waiting on its checks', tone: 'warning' },
  dirty: { text: 'Has conflicts with the base branch', tone: 'danger' },
  blocked: { text: 'Blocked by the branch rules', tone: 'warning' },
  behind: { text: 'Behind the base branch', tone: 'warning' },
  draft: { text: 'Still a draft', tone: 'muted' },
  unknown: { text: 'GitHub is checking whether it can merge', tone: 'muted' },
}

/** Whether it can merge, as the reader is told it: GitHub's word, but never ready while a check holds it. */
export function mergeableCopy(status: PrStatus) {
  if (status.status === 'merged') return { text: 'Merged', tone: 'success' as const }
  if (status.status === 'closed') return { text: 'Closed without merging', tone: 'muted' as const }
  if (mergeAction(status) === 'checks') return checksHoldCopy(status.checks ?? [])
  return mergeStateCopy(status.mergeable_state)
}

/** What holds the merge, by count: the failed checks first, else the ones still running. */
function checksHoldCopy(checks: readonly PrCheck[]) {
  const failed = checks.filter((check) => check.result === 'failed').length
  if (failed) return { text: `${pluralize('check', failed, true)} failed`, tone: 'danger' as const }
  const running = checks.filter((check) => check.result === 'running').length
  return { text: `${pluralize('check', running, true)} running`, tone: 'running' as const }
}

/** GitHub's word on merging, as a reader is told it. */
function mergeStateCopy(state: string) {
  return MERGEABLE[state] ?? null
}

export interface CheckGroup {
  result: PrCheck['result']
  /** How the group reads beside its count: "2 didn't pass". */
  label: string
  checks: PrCheck[]
}

const GROUPS: { result: PrCheck['result']; label: string }[] = [
  { result: 'failed', label: "didn't pass" },
  { result: 'running', label: 'running' },
  { result: 'passed', label: 'passed' },
  { result: 'skipped', label: 'skipped' },
]

/** The checks by how they went, the ones that need looking at first. Empty groups are left out. */
export function checkGroups(checks: readonly PrCheck[]): CheckGroup[] {
  return GROUPS.map((group) => ({ ...group, checks: checks.filter((check) => check.result === group.result) })).filter(
    (group) => group.checks.length > 0,
  )
}

/** The groups on one line: "1 didn't pass · 4 running · 2 passed". */
export function checkGroupsLine(groups: readonly CheckGroup[]): string {
  return groups.map((group) => `${group.checks.length} ${group.label}`).join(' · ')
}

/** The checks with the ones that need looking at first. */
export function checksByUrgency(groups: readonly CheckGroup[]): PrCheck[] {
  return groups.flatMap((group) => group.checks)
}

/** What to say instead of the checks, when there are none to show; null when there are. */
export function checksNote(checks: readonly PrCheck[] | null): string | null {
  if (checks === null) return "CI checks can't be shown yet: our GitHub app needs permission to read them."
  return checks.length === 0 ? 'No checks have run' : null
}

/** How long a finished check took, like "2m 5s". Empty while it runs. */
export function checkDuration(check: PrCheck): string {
  if (!check.started_at || !check.completed_at) return ''
  const seconds = Math.max(0, Math.round((Date.parse(check.completed_at) - Date.parse(check.started_at)) / 1000))
  const minutes = Math.floor(seconds / 60)
  return minutes ? `${minutes}m ${seconds % 60}s` : `${seconds}s`
}

/** What the owner can do about merging now: merge it (which closes the ticket), wait for its checks to pass, have its
 *  conflicts fixed, have it brought up to date, or nothing. The server's rule (`MergeReadiness`): merging waits on
 *  every CI check passed, however ready GitHub is, and on every rule closing the ticket has. */
export function mergeAction(status: PrStatus): 'merge' | 'checks' | 'conflicts' | 'behind' | null {
  if (status.status !== 'open') return null
  // Conflicts or a branch behind its base come first: bringing it up to date runs the checks again anyway.
  if (status.mergeable_state === 'dirty') return 'conflicts'
  if (status.mergeable_state === 'behind') return 'behind'
  if (holdsChecks(status)) return 'checks'
  if (isCleanToMerge(status)) return 'merge'
  return null
}

/** A check failed, so there is something to send to be fixed. */
export function hasFailedCheck(status: PrStatus): boolean {
  return (status.checks ?? []).some((check) => check.result === 'failed')
}

/** It may merge now, by the rule above. */
export function canMergeNow(status: PrStatus | null): boolean {
  return status !== null && mergeAction(status) === 'merge'
}

/** A check failed or is still running: nothing merges until every one has passed. */
function holdsChecks(status: PrStatus): boolean {
  return checkGroups(status.checks ?? []).some((group) => group.result === 'failed' || group.result === 'running')
}

function isCleanToMerge(status: PrStatus): boolean {
  return status.mergeable_state === 'clean' || status.mergeable_state === 'has_hooks'
}
