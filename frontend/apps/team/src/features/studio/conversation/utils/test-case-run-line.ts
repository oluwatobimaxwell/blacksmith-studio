import pluralize from 'pluralize'
import type { TestCaseRun } from '../hooks/use-test-case-run'

/** The line under a test case's card: the tester's note once it marked the case, how often it has run the app
 *  until then. */
export function testCaseRunLine({ mark, note, tries }: Pick<TestCaseRun, 'mark' | 'note' | 'tries'>): string {
  if (mark) return note
  return tries > 1 ? `Ran the app ${pluralize('time', tries, true)}` : 'Running the app'
}
