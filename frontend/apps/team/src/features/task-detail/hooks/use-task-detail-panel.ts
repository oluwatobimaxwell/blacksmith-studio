import { useStateParam } from '@/shared/hooks'
import { TICKET_CASE_PARAM } from '@/shared/ticket-link'

/** The test case open in the ticket's right-hand panel, kept in the URL. */
export function useTaskDetailPanel() {
  const [caseId, setCaseId] = useStateParam(TICKET_CASE_PARAM, '')
  return {
    caseId: caseId || null,
    openCase: setCaseId,
    close: () => setCaseId(''),
  }
}
