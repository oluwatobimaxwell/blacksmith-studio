import pluralize from 'pluralize'
import type { FlowActionRun } from '@blacksmith/api'

/** What a move's stage runs came to, in a few words: "4 steps, 1 failed". */
export function runsSummary(runs: readonly FlowActionRun[]): string {
  const failed = runs.filter((run) => run.status === 'failed').length
  const running = runs.filter((run) => run.status === 'queued' || run.status === 'running').length
  return [pluralize('step', runs.length, true), failed && `${failed} failed`, running && `${running} running`]
    .filter(Boolean)
    .join(', ')
}
