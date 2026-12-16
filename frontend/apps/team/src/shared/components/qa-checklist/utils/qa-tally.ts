import type { TaskQaChecklist } from '../hooks/use-task-qa-checklist'

/** How far the cases have got, in a line: none yet, all passed, or how many passed, failed and are left. */
export function qaTally({ total, passed, failed }: TaskQaChecklist['progress']): string {
  const untested = total - passed - failed
  if (total === 0) return 'No test cases yet'
  if (passed === total) return `All ${total} passed. The work can merge.`
  return [`${passed} of ${total} passed`, failed && `${failed} failed`, untested && `${untested} to test`]
    .filter(Boolean)
    .join(' · ')
}
