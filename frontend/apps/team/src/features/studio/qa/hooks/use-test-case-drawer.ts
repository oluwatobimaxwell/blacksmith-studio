import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useStudioField } from '@/stores'

/** The test case open in the Test cases tab's drawer, kept with the chat's view; none while it is shut. */
export function useTestCaseDrawer(target: ChatTarget) {
  const [caseId, open] = useStudioField(chatOwnerId(target), 'testCase')
  return { caseId: caseId || null, open, close: () => open('') }
}
