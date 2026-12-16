import pluralize from 'pluralize'
import type { LogViewerLine } from '../log-viewer/log-viewer'

const NUMBERED = /^\d+$/

/** Which lines were picked, as the log counts them: by number, or how many from one time to another, since lines
 *  printed in the same second share a time. */
export function logRange(lines: readonly LogViewerLine[]): string {
  const first = lines[0]?.gutter ?? ''
  const last = lines.at(-1)?.gutter ?? ''
  if (NUMBERED.test(first)) return first === last ? `line ${first}` : `lines ${first}–${last}`
  return `${pluralize('line', lines.length, true)} ${first === last ? `at ${first}` : `${first}–${last}`}`
}
