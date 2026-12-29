import type { WorkSet } from '@/shared/components/run-drawer'

/** The sentence for what the project's teammates are doing: one teammate is named, several are counted. */
export function workingNoticeTitle(work: WorkSet, name: string): string {
  if (work.mode === 'stopping') return work.stoppingLine
  const { runs } = work
  if (work.mode === 'queued' && runs.head) {
    return runs.count > 1
      ? `${runs.count} tickets are queued`
      : `${name} is queued to work on ${runs.head.taskCode || 'a ticket'}`
  }
  return work.workingLine(name)
}

/** The line under that sentence while nobody is working yet or a review is clearing; while somebody works the
 *  sentence and its button say it all. */
export function workingNoticeDescription(work: WorkSet): string | undefined {
  if (work.mode === 'stopping') return 'Nothing will be posted to the pull request. This can take a moment to clear.'
  if (work.mode === 'queued') return 'Waiting for room to run. This starts on its own.'
  return undefined
}

/** The notice's button: the drawer's list for work, its details for a review being stopped. */
export function workingActionLabel(mode: string, actionLabel: string): string {
  return mode === 'stopping' ? 'View details' : actionLabel
}
