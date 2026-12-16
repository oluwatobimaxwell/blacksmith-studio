import {
  projectSessionsQaCasesCreate,
  projectSessionsQaCasesEvidenceDestroy,
  projectSessionsQaCasesMarkCreate,
  projectSessionsQaCasesRetrieve,
  projectSessionsQaCasesRetrieveQueryKey,
  projectSessionsQaRetrieve,
  projectSessionsQaRetrieveQueryKey,
  tasksQaCasesCreate,
  tasksQaCasesEvidenceDestroy,
  tasksQaCasesMarkCreate,
  tasksQaCasesRetrieve,
  tasksQaCasesRetrieveQueryKey,
  tasksQaRetrieve,
  tasksQaRetrieveQueryKey,
  type AddQaCaseInputRequest,
  type MarkQaCaseInputRequest,
  type QaCase,
  type QaCaseRecord,
  type QaChecklist,
} from '@blacksmith/api'
import type { ChatTarget } from './chat-target'
import { ownerOnly } from './utils/query-key-prefix'

const sure = { throwOnError: true } as const

/** A ticket's or a chat's test cases: the one place that chooses the ticket's endpoints or the session's. */
export interface ChatQaEndpoints {
  checklistKey: readonly unknown[]
  checklist: (signal?: AbortSignal) => Promise<QaChecklist>
  /** Every one of its cases, as their panels read them. */
  caseKeyPrefix: readonly unknown[]
  caseKey: (caseId: string) => readonly unknown[]
  qaCase: (caseId: string, signal?: AbortSignal) => Promise<QaCaseRecord>
  add: (body: AddQaCaseInputRequest) => Promise<QaCase>
  mark: (caseId: string, body: MarkQaCaseInputRequest) => Promise<QaCase>
  dropEvidence: (caseId: string, evidenceId: string) => Promise<QaCase>
}

export function chatQaEndpoints(target: ChatTarget): ChatQaEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      checklistKey: tasksQaRetrieveQueryKey({ path }),
      checklist: async (signal) => (await tasksQaRetrieve({ path, signal, ...sure })).data,
      caseKeyPrefix: ownerOnly(tasksQaCasesRetrieveQueryKey({ path: { ...path, case_id: '' } }), target.taskId),
      caseKey: (caseId) => tasksQaCasesRetrieveQueryKey({ path: { ...path, case_id: caseId } }),
      qaCase: async (caseId, signal) =>
        (await tasksQaCasesRetrieve({ path: { ...path, case_id: caseId }, signal, ...sure })).data,
      add: async (body) => (await tasksQaCasesCreate({ path, body, ...sure })).data,
      mark: async (caseId, body) =>
        (await tasksQaCasesMarkCreate({ path: { ...path, case_id: caseId }, body, ...sure })).data,
      dropEvidence: async (caseId, evidenceId) =>
        (await tasksQaCasesEvidenceDestroy({ path: { ...path, case_id: caseId, evidence_id: evidenceId }, ...sure }))
          .data,
    }
  }
  const path = { id: target.sessionId }
  return {
    checklistKey: projectSessionsQaRetrieveQueryKey({ path }),
    checklist: async (signal) => (await projectSessionsQaRetrieve({ path, signal, ...sure })).data,
    caseKeyPrefix: ownerOnly(
      projectSessionsQaCasesRetrieveQueryKey({ path: { ...path, case_id: '' } }),
      target.sessionId,
    ),
    caseKey: (caseId) => projectSessionsQaCasesRetrieveQueryKey({ path: { ...path, case_id: caseId } }),
    qaCase: async (caseId, signal) =>
      (await projectSessionsQaCasesRetrieve({ path: { ...path, case_id: caseId }, signal, ...sure })).data,
    add: async (body) => (await projectSessionsQaCasesCreate({ path, body, ...sure })).data,
    mark: async (caseId, body) =>
      (await projectSessionsQaCasesMarkCreate({ path: { ...path, case_id: caseId }, body, ...sure })).data,
    dropEvidence: async (caseId, evidenceId) =>
      (
        await projectSessionsQaCasesEvidenceDestroy({
          path: { ...path, case_id: caseId, evidence_id: evidenceId },
          ...sure,
        })
      ).data,
  }
}
