import { useOptionalQa } from '../../qa/components/qa/qa-context'
import { TestCasesSummary } from './test-cases-summary'

/** Under the turn that last wrote test cases: how the chat's test cases stand. Only in a studio, which has the test
 *  cases; a chat drawn elsewhere, such as the Security page's, shows none. */
export function TestCasesCard() {
  const qa = useOptionalQa()
  return qa && <TestCasesSummary qa={qa} />
}
