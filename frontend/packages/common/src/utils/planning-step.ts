import { parseStepRecord } from './step-record'

/** Whether a `planning` step says the reply started planning (true) or stopped (false); null when the line is not
 *  one. */
export function parsePlanningStep(line: string): boolean | null {
  const on = parseStepRecord(line)?.on
  return typeof on === 'boolean' ? on : null
}
