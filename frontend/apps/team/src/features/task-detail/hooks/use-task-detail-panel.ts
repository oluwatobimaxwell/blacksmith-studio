import { useStateParam } from '@/shared/hooks'

/** The test case open in the ticket's right-hand panel, kept in the URL. */
export function useTaskDetailPanel() {
  const [caseId, setCaseId] = useStateParam('case', '')
  return {
    caseId: caseId || null,
    openCase: setCaseId,
    close: () => setCaseId(''),
  }
}
