import { useState } from 'react'
import { useQa } from '../components/qa/qa-context'
import { useQuickActionsRequestContext } from '../../composer/components/quick-actions-request-context'

/** The quick actions that write test cases. */
const TEST_CASES_ACTIONS = 'test cases'

/** The Test cases page: the checklist, and adding to it either way, the QA engineer's skill opened in the chat beside
 *  the page, or a case written in a dialog. */
export function useTestCasesPage() {
  const qa = useQa()
  const actions = useQuickActionsRequestContext()
  const [isWriting, setIsWriting] = useState(false)
  return {
    qa,
    isEmpty: qa.cases.length === 0,
    /** The dialog writing a case of the reader's own is open. */
    isWriting,
    write: () => setIsWriting(true),
    stopWriting: () => setIsWriting(false),
    askQa: () => actions?.open(TEST_CASES_ACTIONS),
  }
}

export type TestCasesPage = ReturnType<typeof useTestCasesPage>
