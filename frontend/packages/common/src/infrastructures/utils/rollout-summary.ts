import pluralize from 'pluralize'
import type { OverridesDraft } from './environment-overrides-draft'

/** How a deploy replaces what runs as the form stands, in one line: how many at once, the wait between, what a failed
 *  update does, and how long it waits for health. */
export function rolloutSummary(
  draft: Pick<OverridesDraft, 'parallelism' | 'delay' | 'rollback' | 'healthWait'>,
): string {
  const atOnce = Number(draft.parallelism || 1)
  const delay = Number(draft.delay || 0)
  const wait = Number(draft.healthWait || 0)
  return [
    `Replaces ${atOnce} at a time`,
    delay ? `${pluralize('second', delay, true)} apart` : 'with no wait between',
    draft.rollback === 'yes' ? 'rolls back a failed update' : 'pauses a failed update',
    wait ? `waits up to ${pluralize('second', wait, true)} for health` : 'does not wait for health',
  ].join(', ')
}
