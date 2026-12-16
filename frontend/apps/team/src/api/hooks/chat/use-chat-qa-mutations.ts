import { useApiMutation, type QaCaseResultEnum } from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { chatQaEndpoints } from './chat-qa-endpoints'

function invalidated(target: ChatTarget) {
  const api = chatQaEndpoints(target)
  return [[...api.checklistKey], [...api.caseKeyPrefix]]
}

interface Mark {
  caseId: string
  result: QaCaseResultEnum
  note?: string
  uploadIds?: string[]
}

/** Mark one test case passed, failed or untested. A failure carries a note; either may carry evidence already
 *  uploaded. */
export function useMarkQaCase(target: ChatTarget) {
  const api = chatQaEndpoints(target)
  return useApiMutation({
    mutationFn: ({ caseId, result, note = '', uploadIds = [] }: Mark) =>
      api.mark(caseId, { result, note, upload_ids: uploadIds }),
    invalidateKeys: invalidated(target),
  })
}

/** One file taken back off a marked test case. */
export function useDropQaEvidence(target: ChatTarget) {
  const api = chatQaEndpoints(target)
  return useApiMutation({
    mutationFn: ({ caseId, evidenceId }: { caseId: string; evidenceId: string }) =>
      api.dropEvidence(caseId, evidenceId),
    invalidateKeys: invalidated(target),
  })
}

/** A case the owner adds to the checklist themselves. */
export function useAddQaCase(target: ChatTarget) {
  const api = chatQaEndpoints(target)
  return useApiMutation({
    mutationFn: ({ title, steps = '', expected = '' }: { title: string; steps?: string; expected?: string }) =>
      api.add({ title, steps, expected }),
    invalidateKeys: invalidated(target),
  })
}
