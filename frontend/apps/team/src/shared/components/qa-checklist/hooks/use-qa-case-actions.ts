import { useToast } from '@blacksmith/ui-kit'
import type { QaCaseResultEnum } from '@blacksmith/api'
import { useDropQaEvidence, useMarkQaCase, type ChatTarget } from '@/api/hooks/chat'

/** What a mark carries: what went wrong, for a failure, and any files already uploaded. */
export interface QaMarkDetail {
  note: string
  uploadIds: string[]
}

/** Marking a ticket's or a chat's test cases and taking evidence back off one: the mutations alone, no case data. */
export function useQaCaseActions(target: ChatTarget) {
  const toast = useToast()
  const mark = useMarkQaCase(target)
  const drop = useDropQaEvidence(target)
  const fail = (title: string) => (error: Error) => toast({ intent: 'danger', title, description: error.message })

  return {
    isMarking: mark.isPending,
    /** Passed, in one click. */
    pass: (caseId: string) =>
      mark.mutate({ caseId, result: 'passed' }, { onError: fail('Could not save that result') }),
    /** Back to not tested. */
    clear: (caseId: string) =>
      mark.mutate({ caseId, result: 'untested' }, { onError: fail('Could not save that result') }),
    /** Failed with what went wrong, or passed again with proof: what the drawer collected. */
    markWith: (caseId: string, result: QaCaseResultEnum, detail: QaMarkDetail, onMarked?: () => void) =>
      mark.mutate(
        { caseId, result, ...detail },
        { onSuccess: () => onMarked?.(), onError: fail('Could not save that result') },
      ),
    isDropping: drop.isPending,
    dropEvidence: (caseId: string, evidenceId: string) =>
      drop.mutate({ caseId, evidenceId }, { onError: fail('Could not remove that file') }),
  }
}

export type QaCaseActions = ReturnType<typeof useQaCaseActions>
